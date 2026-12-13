import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { getPrisma } from '../services/prisma';
import { AnikotoProvider } from '../providers/AnikotoProvider';
import { AniListProvider } from '../providers/AniListProvider';
import { animeCache } from '../services/cache';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const anikoto = new AnikotoProvider();
const anilist = new AniListProvider();

/**
 * Normalize an AniList Media into the catalogue item shape the frontend
 * renders (string titles, poster, numeric-ish score). Items whose MAL/AniList
 * id matches a cached catalogue row inherit its slug so they deep-link into
 * the site; otherwise `slug` is null and the UI falls back to search.
 */
function mapAniListItem(m: {
  id: number;
  idMal?: number;
  title?: { romaji?: string; english?: string; native?: string };
  coverImage?: { large?: string; extraLarge?: string };
  bannerImage?: string;
  description?: string;
  genres?: string[];
  episodes?: number;
  averageScore?: number;
  status?: string;
  startDate?: { year?: number | null };
}) {
  return {
    id: m.id,
    title: m.title?.english || m.title?.romaji || 'Untitled',
    titles: [m.title?.romaji, m.title?.english, m.title?.native].filter(Boolean).join(', '),
    native: m.title?.native || '',
    slug: null as string | null,
    poster: m.coverImage?.extraLarge || m.coverImage?.large || '',
    background_image: m.bannerImage || '',
    description: m.description || '',
    aired: '',
    season: '',
    year: m.startDate?.year || null,
    status: m.status || '',
    score: m.averageScore != null ? String(m.averageScore / 10) : '',
    rating: '',
    mal_id: m.idMal != null ? String(m.idMal) : '',
    episodes: m.episodes != null ? String(m.episodes) : '',
    ani_id: String(m.id),
    source: 'anilist',
  };
}

/** Fill in `slug` from the local catalogue cache when ids match. */
async function attachSlugs<T extends { slug: string | null; mal_id?: string; ani_id?: string }>(
  items: T[],
): Promise<T[]> {
  try {
    for (const item of items) {
      if (item.slug) continue;
      const row = await getPrisma().anime.findFirst({
        where: {
          OR: [
            ...(item.ani_id ? [{ aniId: item.ani_id }] : []),
            ...(item.mal_id ? [{ malId: item.mal_id }] : []),
          ],
        },
        select: { slug: true },
      });
      if (row) item.slug = row.slug;
    }
  } catch {
    // Cache lookups are best-effort; unlinked items fall back to search links.
  }
  return items;
}

/**
 * Fetch a full series from Anikoto and persist it (brief metadata + episodes).
 * Shared by /sync endpoints and the lazy detail-page sync. Anikoto stays the
 * single source of catalogue truth; the database is a read-through cache.
 */
async function syncAnimeFromAnikoto(anikotoId: number) {
  const seriesData = await anikoto.getSeries(anikotoId);
  if (!seriesData || !seriesData.ok) return null;

  const { anime: brief, episodes } = seriesData.data;
  const normalized = anikoto.normalizeAnimeBrief(brief);
  const normalizedEpisodes = anikoto.normalizeEpisodes(episodes, '');

  const episodeData = normalizedEpisodes.map((ep) => ({
    number: ep.number,
    title: ep.title ?? null,
    episodeEmbedId: ep.episodeEmbedId,
    subEmbedUrl: ep.subEmbedUrl ?? null,
    dubEmbedUrl: ep.dubEmbedUrl ?? null,
  }));

  // Create-or-update the anime first, then upsert episodes by (animeId, number)
  // — Prisma cannot upsert nested children against a not-yet-known parent id.
  const anime = await getPrisma().anime.upsert({
    where: { anikotoId: brief.id.toString() },
    create: {
      title: normalized.title,
      slug: normalized.slug,
      nativeTitle: normalized.nativeTitle ?? null,
      alternativeTitle: normalized.alternativeTitle ?? null,
      description: normalized.description ?? null,
      posterUrl: normalized.posterUrl ?? null,
      bannerUrl: normalized.bannerUrl ?? null,
      rating: brief.rating || null,
      status: normalized.status ?? null,
      episodeCount: normalized.episodes != null ? String(normalized.episodes) : null,
      year: normalized.year ?? null,
      season: normalized.season ?? null,
      source: normalized.source ?? null,
      score: normalized.score ?? null,
      malId: normalized.malId ?? null,
      aniId: normalized.aniId ?? null,
      anikotoId: brief.id.toString(),
      duration: normalized.duration ?? null,
      genres: { create: normalized.genres.map((g) => ({ name: g })) },
      studios: { create: normalized.studios.map((s) => ({ name: s })) },
      types: { create: normalized.types.map((t) => ({ name: t })) },
    },
    update: {
      title: normalized.title,
      nativeTitle: normalized.nativeTitle ?? null,
      alternativeTitle: normalized.alternativeTitle ?? null,
      description: normalized.description ?? null,
      posterUrl: normalized.posterUrl ?? null,
      bannerUrl: normalized.bannerUrl ?? null,
      rating: brief.rating || null,
      status: normalized.status ?? null,
      episodeCount: normalized.episodes != null ? String(normalized.episodes) : null,
      year: normalized.year ?? null,
      season: normalized.season ?? null,
      score: normalized.score ?? null,
      malId: normalized.malId ?? null,
      aniId: normalized.aniId ?? null,
      genres: {
        deleteMany: {},
        create: normalized.genres.map((g) => ({ name: g })),
      },
      studios: {
        deleteMany: {},
        create: normalized.studios.map((s) => ({ name: s })),
      },
      types: {
        deleteMany: {},
        create: normalized.types.map((t) => ({ name: t })),
      },
    },
  });

  for (const ep of episodeData) {
    await getPrisma().episode.upsert({
      where: { animeId_number: { animeId: anime.id, number: ep.number } },
      create: { ...ep, animeId: anime.id },
      update: {
        title: ep.title,
        episodeEmbedId: ep.episodeEmbedId,
        subEmbedUrl: ep.subEmbedUrl,
        dubEmbedUrl: ep.dubEmbedUrl,
      },
    });
  }

  return getPrisma().anime.findUnique({
    where: { id: anime.id },
    include: {
      genres: true,
      studios: true,
      types: true,
      episodes: { orderBy: { number: 'asc' } },
    },
  });
}

// ---------------------------------------------------------------------------
// Paginated catalogue (Anikoto live) — also seeds the local catalogue cache
// ---------------------------------------------------------------------------
router.get('/recent', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const perPage = Math.min(50, Math.max(1, parseInt(req.query.per_page as string) || 20));
    const cacheKey = `anime_recent_${page}_${perPage}`;

    const cached = animeCache.get(cacheKey) as
      | { items: unknown[]; pagination: unknown }
      | null;
    if (cached) {
      return res.json({
        ok: true,
        data: cached.items,
        pagination: cached.pagination,
        cached: true,
      });
    }

    const data = await anikoto.getRecentAnime(page, perPage);
    if (!data || !data.ok) {
      res.status(502).json({ error: 'Failed to fetch anime from Anikoto', cached: false });
      return;
    }

    animeCache.set(cacheKey, { items: data.data, pagination: data.pagination }, 600);

    // Best-effort catalogue seeding: store briefs so detail pages can resolve
    // slugs without a manual sync. Failures here never break the listing.
    try {
      for (const brief of data.data) {
        await getPrisma().anime.upsert({
          where: { anikotoId: String(brief.id) },
          create: {
            title: brief.title,
            slug: brief.slug,
            nativeTitle: brief.native || null,
            alternativeTitle: brief.titles || brief.alternative || null,
            description: brief.description || null,
            posterUrl: brief.poster || null,
            bannerUrl: brief.background_image || null,
            rating: brief.rating || null,
            status: brief.status || null,
            episodeCount: brief.episodes || null,
            year: brief.year || null,
            season: brief.season || null,
            source: brief.source || null,
            score: brief.score || null,
            malId: brief.mal_id || null,
            aniId: brief.ani_id || null,
            anikotoId: String(brief.id),
          },
          update: {
            title: brief.title,
            posterUrl: brief.poster || null,
            bannerUrl: brief.background_image || null,
            score: brief.score || null,
            status: brief.status || null,
            episodeCount: brief.episodes || null,
          },
        });
      }
    } catch (seedError) {
      console.error('Catalogue seeding error (non-fatal):', seedError);
    }

    res.json({
      ok: true,
      data: data.data,
      pagination: data.pagination,
      cached: false,
    });
  } catch (error) {
    console.error('GET /api/anime/recent error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Search — internal database (case-insensitive) + AniList enrichment
// NOTE: static routes must be registered before '/:id' or they get shadowed.
// ---------------------------------------------------------------------------
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = ((req.query.q as string) || '').trim();
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const perPage = Math.min(50, Math.max(1, parseInt(req.query.per_page as string) || 20));

    if (query.length < 2) {
      res.status(400).json({ error: 'Search query must be at least 2 characters' });
      return;
    }

    const where: Prisma.AnimeWhereInput = {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { slug: { contains: query, mode: 'insensitive' } },
        { nativeTitle: { contains: query, mode: 'insensitive' } },
        { alternativeTitle: { contains: query, mode: 'insensitive' } },
      ],
    };

    const [internalResults, total] = await Promise.all([
      getPrisma().anime.findMany({
        where,
        include: {
          genres: true,
          episodes: { take: 1, orderBy: { number: 'asc' } },
        },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      getPrisma().anime.count({ where }),
    ]);

    // AniList enrichment is optional by design: failures degrade to [] silently.
    const anilistResults = await anilist.searchAnime(query, perPage * 2);

    res.json({
      ok: true,
      data: internalResults,
      anilist: (anilistResults || []).map(mapAniListItem),
      pagination: {
        page,
        per_page: perPage,
        total,
        total_pages: Math.max(1, Math.ceil(total / perPage)),
      },
    });
  } catch (error) {
    console.error('GET /api/anime/search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Trending — AniList-backed, graceful fallback to the recent catalogue
// ---------------------------------------------------------------------------
router.get('/trending', async (req: Request, res: Response) => {
  try {
    const perPage = Math.min(25, Math.max(1, parseInt(req.query.per_page as string) || 10));
    const cacheKey = `anime_trending_${perPage}`;

    const cached = animeCache.get(cacheKey);
    if (cached) {
      return res.json({ ok: true, data: cached, cached: true });
    }

    let data = await anilist.getTrending(perPage);
    let mapped = (data || []).map(mapAniListItem);

    if (mapped.length === 0) {
      // AniList is not a mandatory dependency: fall back to the Anikoto
      // catalogue so the rail is never silently empty.
      const fallback = await anikoto.getRecentAnime(1, perPage);
      mapped = (fallback?.data ?? []) as unknown as typeof mapped;
    }

    const withSlugs = await attachSlugs(mapped);

    if (withSlugs.length > 0) {
      animeCache.set(cacheKey, withSlugs, 300);
    }

    res.json({ ok: true, data: withSlugs, cached: false });
  } catch (error) {
    console.error('GET /api/anime/trending error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Popular — by score from the cached catalogue (numeric ordering, not lexical)
// ---------------------------------------------------------------------------
router.get('/popular', async (req: Request, res: Response) => {
  try {
    const perPage = Math.min(50, Math.max(1, parseInt(req.query.per_page as string) || 20));
    const page = Math.max(1, parseInt(req.query.page as string) || 1);

    // `score` is a String column ("8.75"), so sort numerically in memory over
    // the scored subset (personal-scale catalogue; bounded by MAX_SCORED).
    const MAX_SCORED = 500;
    const scored = await getPrisma().anime.findMany({
      where: { score: { not: null } },
      include: {
        genres: true,
        episodes: { take: 1, orderBy: { number: 'asc' } },
      },
      take: MAX_SCORED,
    });

    const sorted = scored
      .map((a) => ({ a, v: parseFloat(a.score || '') }))
      .filter((x) => Number.isFinite(x.v))
      .sort((x, y) => y.v - x.v)
      .map((x) => x.a);

    const total = sorted.length;
    const pageItems = sorted.slice((page - 1) * perPage, page * perPage);

    res.json({
      ok: true,
      data: pageItems,
      pagination: {
        page,
        per_page: perPage,
        total,
        total_pages: Math.max(1, Math.ceil(total / perPage)),
      },
    });
  } catch (error) {
    console.error('GET /api/anime/popular error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Anime by slug — with lazy full sync (episodes) on first detail view
// ---------------------------------------------------------------------------
router.get('/slug/:slug', async (req: Request, res: Response) => {
  try {
    const includeAll = {
      genres: true,
      studios: true,
      types: true,
      episodes: { orderBy: { number: 'asc' as const } },
    };

    let anime = await getPrisma().anime.findUnique({
      where: { slug: req.params.slug },
      include: includeAll,
    });

    // Lazy episode sync: brief seeded from /recent has no episodes yet.
    if (anime && anime.episodes.length === 0) {
      const anikotoId = parseInt(anime.anikotoId, 10);
      if (Number.isFinite(anikotoId)) {
        const synced = await syncAnimeFromAnikoto(anikotoId);
        if (synced) anime = synced;
      }
    }

    if (!anime) {
      res.status(404).json({
        error: 'Anime not found in catalogue. Browse the catalogue first so it can be indexed.',
      });
      return;
    }

    res.json({ ok: true, data: anime });
  } catch (error) {
    console.error('GET /api/anime/slug error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Manual sync endpoints (authenticated — they write to the database)
// ---------------------------------------------------------------------------
router.post('/sync/:anikotoId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const anikotoId = parseInt(req.params.anikotoId, 10);
    if (isNaN(anikotoId)) {
      res.status(400).json({ error: 'Invalid Anikoto ID' });
      return;
    }

    const existing = await getPrisma().anime.findUnique({
      where: { anikotoId: String(anikotoId) },
    });

    const anime = await syncAnimeFromAnikoto(anikotoId);
    if (!anime) {
      res.status(502).json({ error: 'Failed to fetch series from Anikoto' });
      return;
    }

    res.json({
      ok: true,
      data: anime,
      synced: true,
      message: existing ? 'Refreshed from Anikoto' : 'Synced',
    });
  } catch (error) {
    console.error('POST /api/anime/sync error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/sync-batch', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0 || ids.length > 50) {
      res.status(400).json({ error: 'Array of 1-50 Anikoto IDs required' });
      return;
    }

    const results = [];
    let syncedCount = 0;
    let failedCount = 0;

    for (const id of ids) {
      const numericId = parseInt(String(id), 10);
      if (isNaN(numericId)) {
        failedCount++;
        results.push({ id, success: false, error: 'Invalid ID' });
        continue;
      }
      try {
        const anime = await syncAnimeFromAnikoto(numericId);
        if (anime) {
          syncedCount++;
          results.push({ id, success: true });
        } else {
          failedCount++;
          results.push({ id, success: false, error: 'Failed to fetch' });
        }
      } catch (err) {
        failedCount++;
        results.push({ id, success: false, error: String(err) });
      }
    }

    res.json({
      ok: true,
      results,
      summary: { total: ids.length, synced: syncedCount, failed: failedCount },
    });
  } catch (error) {
    console.error('POST /api/anime/sync-batch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Anime by ID — keep this LAST so it cannot shadow static routes above
// ---------------------------------------------------------------------------
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const anime = await getPrisma().anime.findUnique({
      where: { id: req.params.id },
      include: {
        genres: true,
        studios: true,
        types: true,
        episodes: { orderBy: { number: 'asc' } },
      },
    });

    if (!anime) {
      res.status(404).json({ error: 'Anime not found' });
      return;
    }

    res.json({ ok: true, data: anime });
  } catch (error) {
    console.error('GET /api/anime/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
