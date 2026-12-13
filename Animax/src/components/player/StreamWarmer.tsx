"use client";

/**
 * Fires one background request to /api/warm-stream so the stream ID is
 * resolved (and cached) before the user presses Play. Renders nothing.
 *
 * Bandwidth discipline (critical on mobile data):
 * - skipped entirely on Save-Data / 2G / 3G connections
 * - delayed 25s otherwise, so it never competes with video segments
 *   during playback startup
 */

import { useEffect, useRef } from "react";

function connectionInfo(): { saveData: boolean; slow: boolean } {
  if (typeof navigator === "undefined") return { saveData: false, slow: false };
  const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return { saveData: false, slow: false };
  return {
    saveData: !!c.saveData,
    slow: ["slow-2g", "2g", "3g"].includes(c.effectiveType ?? ""),
  };
}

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

    const { saveData, slow } = connectionInfo();
    if (saveData || slow) return; // never spend cellular data/pipe on pre-warming

    const timer = setTimeout(() => {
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
      fetch(`/api/warm-stream?${q.toString()}`).catch(() => {});
    }, 25000); // well after playback startup settles

    return () => clearTimeout(timer);
  }, [tv, movie, season, episode, title, originalTitle, year]);
  return null;
}
