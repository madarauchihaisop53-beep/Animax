/**
 * Same-origin catalogue proxy for the Anikoto API.
 *
 * Allowlist of the two documented endpoints only:
 *   GET /api/catalog/recent-anime?page=&per_page=
 *   GET /api/catalog/series/{id}
 * A small in-memory cache absorbs bursts within the upstream 60 req/120s limit.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  AnikotoError,
  getRecentAnime,
  getSeries,
  type AnikotoListResult,
  type AnikotoSeriesResult,
} from "@/lib/anikoto";

const CACHE_TTL_MS = 4 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map<string, { expires: number; payload: unknown }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) {
    return Promise.resolve(hit.payload as T);
  }
  return load().then((payload) => {
    if (cache.size >= CACHE_MAX) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { expires: Date.now() + CACHE_TTL_MS, payload });
    return payload;
  });
}

function errorResponse(err: unknown): NextResponse {
  if (err instanceof AnikotoError) {
    return NextResponse.json(
      { error: err.kind, message: err.message },
      { status: err.status },
    );
  }
  return NextResponse.json(
    { error: "internal", message: "Unexpected catalog error." },
    { status: 500 },
  );
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await ctx.params;
  const seg = (path ?? []).map((s) => decodeURIComponent(s));

  try {
    if (seg.length === 1 && seg[0] === "recent-anime") {
      const page = Number(req.nextUrl.searchParams.get("page") ?? "1") || 1;
      const perPage = Number(req.nextUrl.searchParams.get("per_page") ?? "24") || 24;
      const payload = await cached<AnikotoListResult>(
        `recent:${page}:${perPage}`,
        () => getRecentAnime(page, perPage),
      );
      return NextResponse.json(payload);
    }

    if (seg.length === 2 && seg[0] === "series" && seg[1]) {
      const payload = await cached<AnikotoSeriesResult>(`series:${seg[1]}`, () =>
        getSeries(seg[1]),
      );
      return NextResponse.json(payload);
    }

    return NextResponse.json(
      { error: "unsupported_catalog_path", message: "Unsupported catalog path." },
      { status: 404 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
