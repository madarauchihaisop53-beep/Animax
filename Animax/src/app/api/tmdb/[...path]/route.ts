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

const ALLOWED_SORT_BY = new Set([
  "popularity.desc",
  "popularity.asc",
  "vote_average.desc",
  "vote_average.asc",
  "first_air_date.desc",
  "first_air_date.asc",
  "primary_release_date.desc",
  "primary_release_date.asc",
]);

function jsonWithCache(data: unknown, sMaxAge: number) {
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": `public, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 2}`,
    },
  });
}

function sanitizeParams(searchParams: URLSearchParams): Record<string, string> {
  const params: Record<string, string> = {};
  searchParams.forEach((raw, k) => {
    if (!SAFE_PARAMS.has(k)) return;
    const v = raw.trim();
    if (!v) return;
    switch (k) {
      case "query":
        params[k] = v.slice(0, 120);
        break;
      case "page": {
        const n = Number(v);
        if (Number.isInteger(n) && n >= 1 && n <= 500) params[k] = String(n);
        break;
      }
      case "sort_by":
        if (ALLOWED_SORT_BY.has(v)) params[k] = v;
        break;
      case "with_genres":
        if (/^\d+(,\d+)*$/.test(v) && v.length <= 64) params[k] = v;
        break;
      case "with_original_language":
        if (/^[a-z]{2}$/.test(v)) params[k] = v;
        break;
      case "first_air_date_year":
      case "primary_release_year":
        if (/^\d{4}$/.test(v)) params[k] = v;
        break;
    }
  });
  return params;
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  const key = path.join("/");
  const params = sanitizeParams(req.nextUrl.searchParams);

  try {
    if (key === "search/multi" || key === "search/tv" || key === "search/movie") {
      if (!params.query) {
        return NextResponse.json({ page: 1, results: [], total_pages: 0, total_results: 0 });
      }
      const data = await tmdbFetch<TmdbPaged<TmdbListResult>>(`/${key}`, { ...params, include_adult: false }, 300);
      return jsonWithCache(data, 300);
    } else if (key === "discover/tv" || key === "discover/movie") {
      const data = await tmdbFetch<TmdbPaged<TmdbListResult>>(`/${key}`, { ...params, include_adult: false }, 600);
      return jsonWithCache(data, 600);
    } else if (key === "genre/tv/list" || key === "genre/movie/list") {
      const data = await tmdbFetch(`/${key}`, {}, 86400);
      return jsonWithCache(data, 86400);
    } else if (/^tv\/\d+$/.test(key)) {
      const data = await tmdbFetch<TmdbTvDetails>(`/${key}`);
      return jsonWithCache(data, 3600);
    } else if (/^tv\/\d+\/season\/\d+$/.test(key)) {
      const data = await tmdbFetch<TmdbSeasonDetails>(`/${key}`, {}, 1800);
      return jsonWithCache(data, 1800);
    } else if (/^tv\/\d+\/similar$/.test(key) || /^movie\/\d+\/similar$/.test(key)) {
      const data = await tmdbFetch<TmdbPaged<TmdbListResult>>(`/${key}`, { page: params.page ?? 1 }, 600);
      return jsonWithCache(data, 600);
    } else if (/^movie\/\d+$/.test(key)) {
      const data = await tmdbFetch<TmdbMovieDetails>(`/${key}`);
      return jsonWithCache(data, 3600);
    }
    return NextResponse.json({ error: "not_allowed", message: "Endpoint not allowed." }, { status: 404 });
  } catch (err) {
    const e = err as TmdbError;
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 502;
    const message =
      status === 429
        ? "Catalog rate limit reached. Try again shortly."
        : status === 404
          ? "Title not found in catalog."
          : "Catalog service is temporarily unavailable.";
    return NextResponse.json({ error: "tmdb_error", message }, { status });
  }
}
