"use client";

/**
 * Play / Resume buttons on series & movie detail pages and the hero.
 * "Resume" appears only when real playback progress exists in localStorage.
 */

import Link from "next/link";
import { useLatestForSeries, useWatchlistToggle } from "@/hooks/useLibrary";
import { episodeLabel } from "@/lib/format";

/** Hero CTA row: Play + My List for the featured item. */
export function PlayButtons({
  mediaType,
  id,
  title,
  posterPath,
  voteAverage,
}: {
  mediaType: "tv" | "movie";
  id: number;
  title: string;
  posterPath: string | null;
  voteAverage: number | null;
}) {
  const isMovie = mediaType === "movie";
  const playHref = isMovie ? `/watch/movie/${id}` : `/watch/tv/${id}/1/1`;
  const { inList, toggle, enabled } = useWatchlistToggle({
    id,
    mediaType,
    title,
    posterPath,
    voteAverage,
  });

  return (
    <>
      <Link
        href={playHref}
        data-tv-focus
        className="btn-gradient app-button px-8 py-4 text-lg"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
        {isMovie ? "Play Movie" : "Play · S1 E1"}
      </Link>
      <button
        type="button"
        onClick={toggle}
        disabled={!enabled}
        aria-pressed={inList}
        data-tv-focus
        className={`btn-glass app-button px-7 py-4 text-base ${inList ? "border-accent/70" : ""}`}
      >
        <span aria-hidden className="text-lg leading-none">{inList ? "✓" : "+"}</span>
        {inList ? "In My List" : "My List"}
      </button>
    </>
  );
}

/**
 * Play / Resume buttons on series & movie detail pages.
 * "Resume" appears only when real playback progress exists in localStorage.
 */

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
        className="btn-gradient app-button min-w-[190px] px-8 py-4 text-lg"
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
          className="btn-glass app-button px-7 py-4 text-base"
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
      className="btn-gradient app-button min-w-[190px] px-8 py-4 text-lg"
    >
      <span aria-hidden>▶</span> Play Movie
    </Link>
  );
}
