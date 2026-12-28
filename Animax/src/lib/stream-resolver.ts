import "server-only";
import { unstable_cache } from "next/cache";
/**
 * Stream resolver: TMDb episode → MegaPlay embed.
 *
 * MegaPlay plays /stream/s-2/{episode_embed_id}/{sub|dub}, and per its docs
 * those embed ids come from the Anikoto catalog (the HiAnime-era library).
 * TMDb is the metadata source; Anikoto is consulted ONLY to resolve stream
 * ids. Resolution = bounded catalog page scan with title/season matching,
 * cached hard (results change rarely).
 */

import { ANIKOTO_BASE, getSeries, type AnikotoEpisode, type AnikotoRow } from "./anikoto";
import { parseSeason, sameFamily } from "./seasons";
import seedRows from "./anikoto-seed.json";

/**
 * Stable seed rows (curated; see gen-anikoto-seed.cjs). The recent-anime feed is a
 * MOVING window — rows drift past MAX_SCAN_PAGES over time and vanish from the
 * resolver even though /series/{id} still serves them. Seed rows never move: they
 * are matched first, before the feed scan.
 */
const seedBundles: RowBundle[] = (seedRows as unknown as AnikotoRow[]).map((row) => ({
  row,
  season: parseSeason(row.title, row.alternative),
}));

export interface ResolvedStream {
  /** MegaPlay s-2 embed id for the episode. */
  embedId: string;
  /** Language versions present on the matched row's embed URLs. */
  langs: { sub: boolean; dub: boolean };
  /** Matched Anikoto row title (for debugging / support). */
  sourceTitle: string;
}

interface RowBundle {
  row: AnikotoRow;
  season: ReturnType<typeof parseSeason>;
}

interface Match {
  bundle: RowBundle;
  score: number;
}

const PAGE_SIZE = 24;
const MAX_SCAN_PAGES = 80; // 1,920 rows — covers the long tail with caching
const CONCURRENCY = 6;
const FETCH_TIMEOUT_MS = 8_000;

/** page index → pre-parsed bundles (module-level; per-instance, 24h semantics via timestamps) */
const pageCache = new Map<number, { at: number; bundles: RowBundle[] }>();
const seriesCache = new Map<string, { at: number; data: Awaited<ReturnType<typeof getSeries>> }>();
const resolveCache = new Map<string, { at: number; value: ResolvedStream | null }>();
/** Failed resolves ("not found") self-heal quickly instead of sticking for the full TTL. */
const NEGATIVE_TTL = 5 * 60 * 1000;
const PAGE_TTL = 24 * 3600 * 1000;
const MAX_CACHED_PAGES = 200;
const MAX_CACHED_SERIES = 200;
const MAX_CACHED_RESOLVES = 500;

function alive(entry: { at: number }, ttl = PAGE_TTL): boolean {
  return Date.now() - entry.at < ttl;
}

function setBounded<K, V>(map: Map<K, V>, key: K, value: V, maxSize: number): void {
  if (map.has(key)) map.delete(key);
  while (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
  map.set(key, value);
}

async function loadPage(page: number): Promise<RowBundle[]> {
  const hit = pageCache.get(page);
  if (hit && alive(hit)) return hit.bundles;
  const res = await fetch(`${ANIKOTO_BASE}/recent-anime?page=${page}&per_page=${PAGE_SIZE}`, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`anikoto page ${page}: HTTP ${res.status}`);
  const body = (await res.json()) as { ok?: boolean; data?: AnikotoRow[] };
  const rows = body.ok === false ? [] : (body.data ?? []);
  const bundles = rows.map((row) => ({
    row,
    season: parseSeason(row.title, row.alternative),
  }));
  // Cache only real catalog rows. An empty/failed page (rate limit, ok:false) must NOT
  // be cached — a poisoned empty entry makes live episodes look "missing" for PAGE_TTL.
  if (bundles.length > 0) {
    setBounded(pageCache, page, { at: Date.now(), bundles }, MAX_CACHED_PAGES);
  }
  return bundles;
}

async function getSeriesCached(id: number) {
  const key = String(id);
  const hit = seriesCache.get(key);
  if (hit && alive(hit)) return hit.data;
  const data = await getSeries(key);
  setBounded(seriesCache, key, { at: Date.now(), data }, MAX_CACHED_SERIES);
  return data;
}

function scoreRow(
  bundle: RowBundle,
  opts: { family: string; seasonNumber: number | null; year?: string | null },
): number {
  if (!sameFamily(bundle.season.baseKey, opts.family)) return -1;
  let score = 10;
  // season marker agreement
  const rowSeason = bundle.season.seasonNumber;
  if (opts.seasonNumber != null) {
    if (rowSeason === opts.seasonNumber) score += 30;
    else if (rowSeason == null && opts.seasonNumber === 1) score += 18; // unmarked row ≈ season 1
    else if (rowSeason == null) score += 2;
    else score -= 25;
  } else if (rowSeason == null) {
    score += 15; // movie / unmarked
  }
  // year proximity
  const rowYear = bundle.row.year ? String(bundle.row.year) : "";
  if (opts.year && rowYear) {
    const d = Math.abs(Number(rowYear) - Number(opts.year));
    score += d === 0 ? 12 : d === 1 ? 6 : d <= 3 ? 0 : -10;
  }
  // prefer rows that actually have episodes
  const eps = Number(bundle.row.episodes ?? 0);
  if (eps > 0) score += 2;
  return score;
}

async function scanForMatch(opts: {
  family: string;
  seasonNumber: number | null;
  year?: string | null;
  upToPage?: number;
}): Promise<RowBundle | null> {
  const limit = Math.min(opts.upToPage ?? MAX_SCAN_PAGES, MAX_SCAN_PAGES);
  let best: Match | null = null;
  // Pass 0: stable seed rows (immune to feed-position drift). Curated rows are
  // authoritative — any positive seed match wins without touching the feed.
  for (const bundle of seedBundles) {
    const score = scoreRow(bundle, opts);
    if (score > 0 && (!best || score > best.score)) best = { bundle, score };
  }
  if (best) return best.bundle;
  for (let start = 1; start <= limit; start += CONCURRENCY) {
    const batch: number[] = [];
    for (let p = start; p <= Math.min(start + CONCURRENCY - 1, limit); p++) batch.push(p);
    const pages = await Promise.all(batch.map((p) => loadPage(p).catch(() => [] as RowBundle[])));
    for (const bundles of pages) {
      for (const bundle of bundles) {
        const score = scoreRow(bundle, opts);
        const current: Match | null = best;
        if (score > 0 && (!current || score > current.score)) {
          best = { bundle, score };
        }
      }
    }
    // good-enough exact match found — stop early
    const done: Match | null = best;
    if (done && done.score >= 40) return done.bundle;
  }
  const final: Match | null = best;
  return final ? final.bundle : null;
}

/** Resolve a TV episode to its MegaPlay embed id. */
async function resolveTvEpisodeImpl(opts: {
  showTitle: string;
  originalTitle?: string | null;
  showYear?: string | null;
  seasonNumber: number;
  episodeNumber: number;
}): Promise<ResolvedStream | null> {
  const cacheKey = `tv:${opts.showTitle}:${opts.originalTitle ?? ""}:${opts.showYear ?? ""}:${opts.seasonNumber}:${opts.episodeNumber}`;
  const rcHit = resolveCache.get(cacheKey);
  if (rcHit && (rcHit.value !== null ? alive(rcHit) : alive(rcHit, NEGATIVE_TTL))) return rcHit.value;

  const family = parseSeason(opts.showTitle, opts.originalTitle).baseKey;
  const bundle = await scanForMatch({
    family,
    seasonNumber: opts.seasonNumber,
    year: opts.showYear,
  });

  let result: ResolvedStream | null = null;
  if (bundle) {
    const detail = await getSeriesCached(bundle.row.id).catch(() => null);
    const episodes: AnikotoEpisode[] = detail?.data?.episodes ?? [];
    const ep = episodes.find((e) => Number(e.number) === opts.episodeNumber);
    if (ep?.episode_embed_id) {
      result = {
        embedId: String(ep.episode_embed_id),
        langs: { sub: Boolean(ep.embed_url?.sub), dub: Boolean(ep.embed_url?.dub) },
        sourceTitle: bundle.row.title,
      };
    }
  }

  setBounded(resolveCache, cacheKey, { at: Date.now(), value: result }, MAX_CACHED_RESOLVES);
  return result;
}

/** Resolve an anime movie to its MegaPlay embed id (plays as episode 1). */
async function resolveMovieStreamImpl(opts: {
  movieTitle: string;
  originalTitle?: string | null;
  year?: string | null;
}): Promise<ResolvedStream | null> {
  const cacheKey = `movie:${opts.movieTitle}:${opts.originalTitle ?? ""}:${opts.year ?? ""}`;
  const rcHit = resolveCache.get(cacheKey);
  if (rcHit && (rcHit.value !== null ? alive(rcHit) : alive(rcHit, NEGATIVE_TTL))) return rcHit.value;

  const family = parseSeason(opts.movieTitle, opts.originalTitle).baseKey;
  const bundle = await scanForMatch({ family, seasonNumber: null, year: opts.year });

  let result: ResolvedStream | null = null;
  if (bundle) {
    const detail = await getSeriesCached(bundle.row.id).catch(() => null);
    const episodes: AnikotoEpisode[] = detail?.data?.episodes ?? [];
    const ep = episodes.find((e) => Number(e.number) === 1) ?? episodes[0];
    if (ep?.episode_embed_id) {
      result = {
        embedId: String(ep.episode_embed_id),
        langs: { sub: Boolean(ep.embed_url?.sub), dub: Boolean(ep.embed_url?.dub) },
        sourceTitle: bundle.row.title,
      };
    }
  }

  setBounded(resolveCache, cacheKey, { at: Date.now(), value: result }, MAX_CACHED_RESOLVES);
  return result;
}

/**
 * Persistent resolution cache. Only positive hits are stored in Next's 6h data
 * cache so transient upstream misses self-heal via the 5m in-memory negative
 * TTL instead of staying stuck "not found" for 6 hours.
 */
const resolveTvCached = unstable_cache(
  async (opts: {
    showTitle: string;
    originalTitle?: string | null;
    showYear?: string | null;
    seasonNumber: number;
    episodeNumber: number;
  }) => {
    const res = await resolveTvEpisodeImpl(opts);
    if (!res) throw new Error("MISS");
    return res;
  },
  ["stream:tv-v1"],
  { revalidate: 21600 },
);

const resolveMovieCached = unstable_cache(
  async (opts: {
    movieTitle: string;
    originalTitle?: string | null;
    year?: string | null;
  }) => {
    const res = await resolveMovieStreamImpl(opts);
    if (!res) throw new Error("MISS");
    return res;
  },
  ["stream:movie-v1"],
  { revalidate: 21600 },
);

export const resolveTvEpisode = (opts: {
  showTitle: string;
  originalTitle?: string | null;
  showYear?: string | null;
  seasonNumber: number;
  episodeNumber: number;
}): Promise<ResolvedStream | null> => resolveTvCached(opts).catch(() => null);

export const resolveMovieStream = (opts: {
  movieTitle: string;
  originalTitle?: string | null;
  year?: string | null;
}): Promise<ResolvedStream | null> => resolveMovieCached(opts).catch(() => null);
