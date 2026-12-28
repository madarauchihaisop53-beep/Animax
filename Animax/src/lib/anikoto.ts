/**
 * Animax — Anikoto catalogue client (server-side only).
 *
 * Implements ONLY the two documented endpoints (verified 2026-12-13):
 *   GET /recent-anime?page=&per_page=
 *   GET /series/{id}
 * Docs: https://anikotoapi.site — "call the API from your backend, cache or
 * store results… Avoid calling this API directly from production front-end
 * JavaScript." Hence this server-only module + the /api/catalog proxy.
 *
 * Rate limit: 60 requests / 120s per IP. Fetches use ISR revalidation and the
 * proxy layer adds an in-memory cache on top.
 */

import "server-only";

export const ANIKOTO_BASE = process.env.ANIKOTO_API_BASE || "https://anikotoapi.site";

export interface AnikotoTerms {
  genre?: string[];
  producers?: string[];
  studios?: string[];
  type?: string[];
}

export interface AnikotoRow {
  id: number;
  title: string;
  alternative: string | null;
  titles: string | null;
  native: string | null;
  slug: string | null;
  /** Age rating ("G", "PG-13", …) — NOT the quality score (see `score`). */
  rating: string | null;
  poster: string | null;
  is_sub: number | null;
  description: string | null;
  aired: string | null;
  season: string | null;
  year: number | null;
  /** Minutes per episode, as a string when present. */
  duration: string | null;
  status: string | null;
  /** Community score as a decimal string ("7.56"). */
  score: string | null;
  mal_id: string | null;
  /** Total episode count as a string when known. */
  episodes: string | null;
  ani_id: string | null;
  source: string | null;
  s_id: number | null;
  background_image: string | null;
  updated_at: string | null;
  next_air_schedule_time: number | null;
  next_air_ep: number | null;
  terms_by_type?: AnikotoTerms;
}

export interface AnikotoEpisode {
  id: number;
  title: string | null;
  jp_title: string | null;
  number: number;
  /** Stable id for MegaPlay: /stream/s-2/{episode_embed_id}/{sub|dub}. */
  episode_embed_id: string;
  embed_url: { sub?: string | null; dub?: string | null };
  updated_at: string | null;
}

export interface AnikotoListResult {
  ok: boolean;
  data: AnikotoRow[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

export interface AnikotoSeriesResult {
  ok: boolean;
  data: {
    anime: AnikotoRow;
    episodes: AnikotoEpisode[];
  };
}

export class AnikotoError extends Error {
  status: number;
  kind: "rate_limited" | "catalog_error" | "not_found";
  constructor(message: string, status: number, kind: AnikotoError["kind"] = "catalog_error") {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

async function anikotoGet<T>(path: string): Promise<T> {
  const res = await fetch(`${ANIKOTO_BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(8_000),
  });
  if (res.status === 429) {
    throw new AnikotoError("Too many requests to the catalog. Please wait a moment.", 429, "rate_limited");
  }
  if (res.status === 404) {
    throw new AnikotoError("Not found in the catalog.", 404, "not_found");
  }
  if (!res.ok) {
    throw new AnikotoError(`Catalog request failed (${res.status}).`, res.status);
  }
  const body = (await res.json()) as T & { ok?: boolean; code?: string; error?: string };
  // Anikoto reports misses as HTTP 200 with ok:false.
  if (body && body.ok === false) {
    const notFound = body.code === "not_found";
    throw new AnikotoError(
      notFound ? "Not found in the catalog." : body.error || "Catalog request failed.",
      notFound ? 404 : 502,
      notFound ? "not_found" : "catalog_error",
    );
  }
  return body;
}

export async function getRecentAnime(page = 1, perPage = 24): Promise<AnikotoListResult> {
  const p = Math.max(1, Math.floor(page) || 1);
  const n = Math.min(50, Math.max(1, Math.floor(perPage) || 24));
  return anikotoGet<AnikotoListResult>(`/recent-anime?page=${p}&per_page=${n}`);
}

export async function getSeries(id: number | string): Promise<AnikotoSeriesResult> {
  return anikotoGet<AnikotoSeriesResult>(`/series/${encodeURIComponent(String(id))}`);
}
