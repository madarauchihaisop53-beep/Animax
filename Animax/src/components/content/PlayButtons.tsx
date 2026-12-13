"use client";

/**
 * Play / Resume buttons on series detail pages.
 * "Resume" appears only when real playback progress exists in localStorage.
 */

import Link from "next/link";
import { useLatestForSeries } from "@/hooks/useLibrary";

export function SeriesPlayButtons({
  seriesId,
  startEpisode = 1,
  seasonTag,
  kind = "series",
}: {
  seriesId: number;
  startEpisode?: number;
  /** Short season tag like "S2" — episode labels read "S2 E1". */
  seasonTag?: string | null;
  /** "movie" renders "Play Movie" for single-sitting entries. */
  kind?: "series" | "movie";
}) {
  const latest = useLatestForSeries(seriesId);
  const ep = (n: number) => (seasonTag ? `${seasonTag} E${n}` : `Ep ${n}`);
  const resumable =
    latest &&
    !latest.ended &&
    latest.percent > 2 &&
    latest.percent < 95 &&
    latest.episode != null &&
    latest.currentTime > 10;

  const href = resumable
    ? `/watch/${seriesId}/${latest!.episode}`
    : `/watch/${seriesId}/${startEpisode}`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={href}
        data-tv-focus
        className="inline-flex min-w-[190px] items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-lg font-bold text-accent-ink hover:bg-[#ffd479]"
      >
        <span aria-hidden>▶</span>
        {resumable
          ? `Resume · ${ep(latest!.episode ?? startEpisode)}`
          : kind === "movie"
            ? "Play Movie"
            : `Play · ${ep(startEpisode)}`}
      </Link>
      {resumable && (
        <Link
          href={`/watch/${seriesId}/${startEpisode}`}
          data-tv-focus
          className="inline-flex items-center justify-center gap-2 glass rounded-xl px-6 py-3.5 font-semibold text-white hover:bg-white/20"
        >
          Start from {ep(startEpisode)}
        </Link>
      )}
    </div>
  );
}
