/**
 * Animax — TMDb API client (server-side only).
 *
 * All visible metadata comes from TMDb (catalog, search, seasons/episodes).
 * The API key lives in server environment variables and is never exposed
 * to the browser. Responses are cached with HTTP-level revalidation.
 */

import "server-only";
import { cache } from "react";

export const TMDB_API_BASE = "https://api.themoviedb.org/3";
const TMDB_TIMEOUT_MS = 10_000;

export type MediaType = "movie" | "tv";

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbListResult {
  id: number;
  media_type?: MediaType;
  title?: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  vote_average: number;
  vote_count: number;
  genre_ids?: number[];
  release_date?: string;
  first_air_date?: string;
  popularity?: number;
  adult?: boolean;
  original_language?: string;
}

export interface TmdbPaged<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string | null;
  runtime: number | null;
  vote_average: number;
}

export interface TmdbSeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  poster_path: string | null;
  air_date: string | null;
}

export interface TmdbSeasonDetails {
  id: number;
  season_number: number;
  name: string;
  overview: string;
  poster_path: string | null;
  air_date: string | null;
  episodes: TmdbEpisode[];
}

export interface TmdbMovieDetails {
  id: number;
  title: string;
  original_title: string;
  tagline: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: TmdbGenre[];
  release_date: string;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
  status: string;
  imdb_id: string | null;
  original_language: string;
  popularity: number;
  adult: boolean;
}

export interface TmdbTvDetails {
  id: number;
  name: string;
  original_name: string;
  tagline: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: TmdbGenre[];
  first_air_date: string;
  last_air_date: string | null;
  status: string;
  number_of_seasons: number;
  number_of_episodes: number;
  seasons: TmdbSeasonSummary[];
  vote_average: number;
  vote_count: number;
  original_language: string;
  popularity: number;
  created_by: { id: number; name: string }[];
  networks: { id: number; name: string; logo_path: string | null }[];
  episode_run_time: number[];
}

export class TmdbError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "TmdbError";
    this.status = status;
  }
}

type Params = Record<string, string | number | boolean | undefined | null>;

function assertPositiveInt(raw: number | string, label: string): string {
  const s = String(raw).trim();
  if (!/^\d+$/.test(s) || Number(s) <= 0) {
    throw new TmdbError(`Invalid ${label}.`, 404);
  }
  return s;
}

function assertNonNegativeInt(raw: number, label: string): number {
  if (!Number.isInteger(raw) || raw < 0) {
    throw new TmdbError(`Invalid ${label}.`, 404);
  }
  return raw;
}

function authHeaders(): HeadersInit {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (token) return { Authorization: `Bearer ${token}` };
  return {};
}

function authQuery(url: URL): void {
  if (!process.env.TMDB_READ_ACCESS_TOKEN && process.env.TMDB_API_KEY) {
    url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  }
}

export async function tmdbFetch<T>(
  path: string,
  params: Params = {},
  revalidateSeconds = 3600,
): Promise<T> {
  if (!process.env.TMDB_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) {
    throw new TmdbError("TMDb is not configured (missing TMDB_API_KEY / TMDB_READ_ACCESS_TOKEN).", 500);
  }
  const url = new URL(`${TMDB_API_BASE}${path}`);
  authQuery(url);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", ...authHeaders() },
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new TmdbError(
      isTimeout ? "TMDb request timed out." : "TMDb network error.",
      isTimeout ? 504 : 502,
    );
  }

  if (res.status === 429) {
    throw new TmdbError("TMDb rate limit reached. Try again shortly.", 429);
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as { status_message?: string };
      if (body?.status_message) detail = body.status_message;
    } catch {
      /* ignore */
    }
    throw new TmdbError(`TMDb error ${res.status}: ${detail}`, res.status);
  }
  return (await res.json()) as T;
}

/* ------------------------------ Discovery -------------------------------- */

export interface DiscoverParams {
  genres?: string;
  year?: string;
  sortBy?: string;
  page?: number;
  language?: string;
  voteCountGte?: number;
}

function discoverParams(p: DiscoverParams): Params {
  const params: Params = { page: p.page ?? 1, include_adult: false };
  if (p.genres) params.with_genres = p.genres;
  if (p.sortBy) params.sort_by = p.sortBy;
  if (p.language) params.with_original_language = p.language;
  if (p.voteCountGte) params["vote_count.gte"] = p.voteCountGte;
  return params;
}

export const discoverMovies = (p: DiscoverParams = {}) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>("/discover/movie", {
    ...discoverParams(p),
    ...(p.year ? { primary_release_year: p.year } : {}),
  }, 600);

export const discoverTv = (p: DiscoverParams = {}) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>("/discover/tv", {
    ...discoverParams(p),
    ...(p.year ? { first_air_date_year: p.year } : {}),
  }, 600);

function combineAnimeGenres(extra?: string): string {
  if (!extra) return "16";
  const ids = new Set(["16"]);
  for (const part of extra.split(",")) {
    const trimmed = part.trim();
    if (/^\d+$/.test(trimmed)) ids.add(trimmed);
  }
  return [...ids].join(",");
}

/** Anime = Animation genre (16) with Japanese original language — real TMDb discover. */
export const getAnimeSeries = (
  page = 1,
  sortBy = "popularity.desc",
  voteCountGte?: number,
  extra?: { genres?: string; year?: string },
) =>
  discoverTv({
    genres: combineAnimeGenres(extra?.genres),
    language: "ja",
    sortBy,
    page,
    voteCountGte,
    year: extra?.year && /^\d{4}$/.test(extra.year) ? extra.year : undefined,
  });

export const getAnimeMovies = (
  page = 1,
  sortBy = "popularity.desc",
  extra?: { genres?: string; year?: string },
) =>
  discoverMovies({
    genres: combineAnimeGenres(extra?.genres),
    language: "ja",
    sortBy,
    page,
    year: extra?.year && /^\d{4}$/.test(extra.year) ? extra.year : undefined,
  });

export const searchMulti = (query: string, page = 1) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>("/search/multi", { query, page, include_adult: false }, 300);

export const searchTv = (query: string, page = 1) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>("/search/tv", { query, page, include_adult: false }, 300);

export const searchMovies = (query: string, page = 1) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>("/search/movie", { query, page, include_adult: false }, 300);

export const getMovieDetails = cache((id: number | string) =>
  tmdbFetch<TmdbMovieDetails>(`/movie/${assertPositiveInt(id, "movie id")}`),
);

export const getSimilarMovies = (id: number | string) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>(`/movie/${assertPositiveInt(id, "movie id")}/similar`);

export const getTvDetails = cache((id: number | string) =>
  tmdbFetch<TmdbTvDetails>(`/tv/${assertPositiveInt(id, "series id")}`),
);

export const getSimilarTv = (id: number | string) =>
  tmdbFetch<TmdbPaged<TmdbListResult>>(`/tv/${assertPositiveInt(id, "series id")}/similar`);

export const getTvSeason = cache((id: number | string, season: number) =>
  tmdbFetch<TmdbSeasonDetails>(
    `/tv/${assertPositiveInt(id, "series id")}/season/${assertNonNegativeInt(season, "season")}`,
    {},
    1800,
  ),
);

export const getTvGenres = () =>
  tmdbFetch<{ genres: TmdbGenre[] }>("/genre/tv/list", {}, 86400);

export const getMovieGenres = () =>
  tmdbFetch<{ genres: TmdbGenre[] }>("/genre/movie/list", {}, 86400);

/* ------------------------------- Helpers -------------------------------- */

export const ANIME_GENRE_ID = 16;

/** Anime-only filter used everywhere (the library is strictly anime). */
export function isAnimeItem(item: TmdbListResult): boolean {
  return (item.genre_ids ?? []).includes(ANIME_GENRE_ID);
}

export function titleOf(item: TmdbListResult | TmdbMovieDetails | TmdbTvDetails): string {
  if ("title" in item && item.title) return item.title;
  if ("name" in item && item.name) return item.name;
  return "Untitled";
}

export function mediaTypeOf(item: TmdbListResult): MediaType | null {
  if (item.media_type === "movie" || item.media_type === "tv") return item.media_type;
  if (item.title || item.release_date) return "movie";
  if (item.name || item.first_air_date) return "tv";
  return null;
}

export function yearOf(item: TmdbListResult | TmdbMovieDetails | TmdbTvDetails): string {
  const date =
    ("release_date" in item ? item.release_date : undefined) ||
    ("first_air_date" in item ? item.first_air_date : undefined) ||
    "";
  return date ? date.slice(0, 4) : "";
}
