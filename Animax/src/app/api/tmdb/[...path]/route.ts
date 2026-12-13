/**
 * Same-origin TMDb proxy for client components — keeps the API key on the
 * server. Strict allowlist of catalog endpoints (no arbitrary paths).
 */

import { NextRequest, NextResponse } from "next/server";
import {
  tmdbFetch,
  TmdbError,
  type TmdbPaged,
  type TmdbListResult,
  type TmdbSeasonDetails,
  type TmdbMovieDetails,
  type TmdbTvDetails,
} from "@/lib/tmdb";

const SAFE_PARAMS = new Set([
  "query",
  "page",
  "sort_by",
  "with_genres",
  "with_original_language",
  "first_air_date_year",
  "primary_release_year",
]);

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  const key = path.join("/");
  const params: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    if (SAFE_PARAMS.has(k)) params[k] = v;
  });

  try {
    let data: unknown;
    if (key === "search/multi") {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>("/search/multi", { ...params, include_adult: false }, 300);
    } else if (key === "search/tv") {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>("/search/tv", { ...params, include_adult: false }, 300);
    } else if (key === "search/movie") {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>("/search/movie", { ...params, include_adult: false }, 300);
    } else if (key === "discover/tv") {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>("/discover/tv", { ...params, include_adult: false }, 600);
    } else if (key === "discover/movie") {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>("/discover/movie", { ...params, include_adult: false }, 600);
    } else if (key === "genre/tv/list") {
      data = await tmdbFetch("/genre/tv/list", {}, 86400);
    } else if (key === "genre/movie/list") {
      data = await tmdbFetch("/genre/movie/list", {}, 86400);
    } else if (/^tv\/\d+$/.test(key)) {
      data = await tmdbFetch<TmdbTvDetails>(`/${key}`);
    } else if (/^tv\/\d+\/season\/\d+$/.test(key)) {
      data = await tmdbFetch<TmdbSeasonDetails>(`/${key}`, {}, 1800);
    } else if (/^tv\/\d+\/similar$/.test(key)) {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>(`/${key}`, { page: params.page ?? 1 }, 600);
    } else if (/^movie\/\d+$/.test(key)) {
      data = await tmdbFetch<TmdbMovieDetails>(`/${key}`);
    } else if (/^movie\/\d+\/similar$/.test(key)) {
      data = await tmdbFetch<TmdbPaged<TmdbListResult>>(`/${key}`, { page: params.page ?? 1 }, 600);
    } else {
      return NextResponse.json({ error: "not_allowed", message: "Endpoint not allowed." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    const e = err as TmdbError;
    return NextResponse.json(
      { error: "tmdb_error", message: e.message || "Upstream error." },
      { status: e.status && e.status < 600 ? e.status : 502 },
    );
  }
}
