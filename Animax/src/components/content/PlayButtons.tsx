"use client";

/**
 * Play / Resume buttons on series & movie detail pages.
 * "Resume" appears only when real playback progress exists in localStorage.
 */

import Link from "next/link";
import { useLatestForSeries } from "@/hooks/useLibrary";
import { episodeLabel } from "@/lib/format";

export function SeriesPlayButtons({
  tvId,
  startSeason = 1,
  startEpisode = 1,
}: {
  tvId: number;
  startSeason?: number;
  startEpisode?: number;
}) {
  const latest = useLatestForSeries("tv", tvId);
  const resumable =
    latest &&
    !latest.ended &&
    latest.percent > 2 &&
    latest.percent < 95 &&
    latest.episode != null &&
    latest.currentTime > 10;

  const resumeSeason = resumable ? (latest!.season ?? 1) : startSeason;
  const resumeEpisode = resumable ? latest!.episode! : startEpisode;
  const href = `/watch/tv/${tvId}/${resumeSeason}/${resumeEpisode}`;
  const startHref = `/watch/tv/${tvId}/${startSeason}/${startEpisode}`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={href}
        data-tv-focus
        className="inline-flex min-w-[190px] items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-lg font-bold text-accent-ink hover:bg-[#ffd479]"
      >
        <span aria-hidden>▶</span>
        {resumable
          ? `Resume · ${episodeLabel(resumeSeason, resumeEpisode!)}`
          : `Play · ${episodeLabel(startSeason, startEpisode)}`}
      </Link>
      {resumable && (
        <Link
          href={startHref}
          data-tv-focus
          className="inline-flex items-center justify-center gap-2 glass rounded-xl px-6 py-3.5 font-semibold text-white hover:bg-white/20"
        >
          Start from {episodeLabel(startSeason, startEpisode)}
        </Link>
      )}
    </div>
  );
}

export function MoviePlayButton({ movieId }: { movieId: number }) {
  return (
    <Link
      href={`/watch/movie/${movieId}`}
      data-tv-focus
      className="inline-flex min-w-[190px] items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-lg font-bold text-accent-ink hover:bg-[#ffd479]"
    >
      <span aria-hidden>▶</span> Play Movie
    </Link>
  );
}
