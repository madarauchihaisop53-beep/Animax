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

function seen(key: string): boolean {
  const now = Date.now();
  for (const [k, t] of recent) if (now - t > DEDUPE_MS) recent.delete(k);
  if (recent.has(key)) return true;
  recent.set(key, now);
  return false;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const movieTitle = sp.get("movie");
  if (movieTitle) {
    const key = `m:${movieTitle}:${sp.get("year") ?? ""}`;
    if (!seen(key)) {
      await resolveMovieStream({
        movieTitle,
        originalTitle: sp.get("otitle") ?? null,
        year: sp.get("year") ?? null,
      }).catch(() => null);
    }
    return NextResponse.json({ ok: true });
  }

  const tv = sp.get("tv");
  const s = Number(sp.get("s") ?? "1");
  const e = Number(sp.get("e") ?? "1");
  const id = Number(tv);
  if (!id || !Number.isFinite(id) || id <= 0) return NextResponse.json({ ok: false }, { status: 400 });
  const key = `t:${id}:${s}x${e}`;
  if (!seen(key)) {
    await resolveTvEpisode({
      showTitle: sp.get("title") ?? "",
      originalTitle: sp.get("otitle") ?? null,
      showYear: sp.get("year") ?? null,
      seasonNumber: s,
      episodeNumber: e,
    }).catch(() => null);
  }
  return NextResponse.json({ ok: true });
}
