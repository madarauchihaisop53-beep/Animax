import { NextRequest, NextResponse } from "next/server";
import { resolveTvEpisode, resolveMovieStream } from "@/lib/stream-resolver";

/**
 * Background stream pre-resolution.
 *
 * The series/movie/watch pages fire this while the user reads, so the
 * stream ID is already in the persistent cache by the time they press Play.
 * Returns { ok } only — no data leak.
 */

const recent = new Map<string, number>();
const DEDUPE_MS = 60_000;
const MAX_RECENT = 500;

function seen(key: string): boolean {
  const now = Date.now();
  const prev = recent.get(key);
  if (prev !== undefined && now - prev <= DEDUPE_MS) return true;
  if (recent.size >= MAX_RECENT) {
    for (const [k, t] of recent) {
      if (now - t > DEDUPE_MS) recent.delete(k);
    }
    while (recent.size >= MAX_RECENT) {
      const oldest = recent.keys().next().value;
      if (oldest === undefined) break;
      recent.delete(oldest);
    }
  }
  recent.set(key, now);
  return false;
}

function cleanStr(val: string | null, maxLen = 140): string {
  return val ? val.trim().slice(0, maxLen) : "";
}

function cleanYear(val: string | null): string | null {
  const trimmed = val?.trim() ?? "";
  return /^\d{4}$/.test(trimmed) ? trimmed : null;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const headers = { "Cache-Control": "private, max-age=60" };

  const movieTitle = cleanStr(sp.get("movie"));
  if (movieTitle) {
    const year = cleanYear(sp.get("year"));
    const key = `m:${movieTitle}:${year ?? ""}`;
    if (!seen(key)) {
      await resolveMovieStream({
        movieTitle,
        originalTitle: cleanStr(sp.get("otitle")) || null,
        year,
      }).catch(() => null);
    }
    return NextResponse.json({ ok: true }, { headers });
  }

  const tv = sp.get("tv");
  const s = Number(sp.get("s") ?? "1");
  const e = Number(sp.get("e") ?? "1");
  const id = Number(tv);
  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !Number.isInteger(s) ||
    s < 0 ||
    !Number.isInteger(e) ||
    e < 1
  ) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const key = `t:${id}:${s}x${e}`;
  if (!seen(key)) {
    await resolveTvEpisode({
      showTitle: cleanStr(sp.get("title")),
      originalTitle: cleanStr(sp.get("otitle")) || null,
      showYear: cleanYear(sp.get("year")),
      seasonNumber: s,
      episodeNumber: e,
    }).catch(() => null);
  }
  return NextResponse.json({ ok: true }, { headers });
}
