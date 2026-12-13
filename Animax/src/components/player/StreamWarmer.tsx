"use client";

/**
 * Fires one background request to /api/warm-stream so the stream ID is
 * resolved (and cached) before the user presses Play. Renders nothing.
 */

import { useEffect, useRef } from "react";

export function StreamWarmer({
  tv,
  movie,
  season = 1,
  episode = 1,
  title,
  originalTitle,
  year,
}: {
  tv?: number;
  /** Movie title (the resolver keys movies by title). */
  movie?: string;
  season?: number;
  episode?: number;
  title?: string;
  originalTitle?: string | null;
  year?: string | null;
}) {
  const doneRef = useRef<string>("");
  useEffect(() => {
    if (!tv && !movie) return;
    const key = tv ? `t:${tv}:${season}x${episode}` : `m:${movie}`;
    if (doneRef.current === key) return;
    doneRef.current = key;
    const q = new URLSearchParams();
    if (tv) {
      q.set("tv", String(tv));
      q.set("s", String(season));
      q.set("e", String(episode));
    } else if (movie) {
      q.set("movie", movie);
    }
    if (title) q.set("title", title);
    if (originalTitle) q.set("otitle", originalTitle);
    if (year) q.set("year", year);
    fetch(`/api/warm-stream?${q.toString()}`, { keepalive: true }).catch(() => {});
  }, [tv, movie, season, episode, title, originalTitle, year]);
  return null;
}
