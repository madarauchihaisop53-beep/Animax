"use client";

/**
 * Season & episode selector (remote-friendly). Episode metadata comes from
 * TMDb (preloaded or lazily fetched via the proxy); watched progress comes
 * from localStorage (real playback callbacks only).
 */

import Image from "next/image";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { apiGet } from "@/lib/client-api";
import type { TmdbSeasonDetails, TmdbSeasonSummary } from "@/lib/tmdb";
import { imageUrl } from "@/lib/images";
import {
  LIBRARY_CHANGED_EVENT,
  allProgress,
  getRawProgress,
  progressKey,
  type ProgressMap,
} from "@/lib/storage";
import { episodeLabel, formatClock, formatRating } from "@/lib/format";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";

const EMPTY_PROGRESS: ProgressMap = {};

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function EpisodeList({
  tvId,
  seasons,
  currentSeason,
  currentEpisode,
  seasonData,
  onPlay,
}: {
  tvId: number;
  seasons: TmdbSeasonSummary[];
  currentSeason: number;
  currentEpisode?: number;
  /** Preloaded season payload (from the server page). */
  seasonData?: TmdbSeasonDetails | null;
  onPlay: (season: number, episode: number) => void;
}) {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => "");
  const progressMap = useMemo(() => (raw ? allProgress() : EMPTY_PROGRESS), [raw]);
  const playableSeasons = useMemo(
    () => seasons.filter((s) => s.episode_count > 0 && s.season_number > 0),
    [seasons],
  );
  const [season, setSeason] = useState(currentSeason);
  const [data, setData] = useState<TmdbSeasonDetails | null>(seasonData ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSeason(currentSeason);
  }, [currentSeason, tvId]);

  useEffect(() => {
    if (season === currentSeason && seasonData) {
      setData(seasonData);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    apiGet<TmdbSeasonDetails>(`tv/${tvId}/season/${season}`, {}, controller.signal)
      .then((d) => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message || "Could not load episodes.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [tvId, season, currentSeason, seasonData]);

  return (
    <div className="flex flex-col gap-4 pb-8">
      {playableSeasons.length > 1 && (
        <Select
          label="Season"
          value={String(season)}
          onChange={(v) => setSeason(Number(v))}
          options={playableSeasons.map((s) => ({
            value: String(s.season_number),
            label: `${s.name || `Season ${s.season_number}`} · ${s.episode_count} episodes`,
          }))}
        />
      )}

      {loading && <Spinner label="Loading episodes" />}
      {error && <p className="text-sm text-danger">{error}</p>}

      {data && !loading && (
        <ul className="flex flex-col gap-2">
          {data.episodes.map((ep) => {
            const active = ep.season_number === currentSeason && ep.episode_number === currentEpisode;
            const pKey = progressKey({ id: tvId, mediaType: "tv", season: ep.season_number, episode: ep.episode_number });
            const progress = Object.hasOwn(progressMap, pKey) ? progressMap[pKey] : null;
            const pct = progress && !progress.ended ? Math.round(progress.percent) : progress?.ended ? 100 : 0;
            return (
              <li key={ep.id}>
                <button
                  data-tv-focus
                  onClick={() => onPlay(ep.season_number, ep.episode_number)}
                  className={`flex w-full gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? "border-accent/70 bg-accent/10"
                      : "border-white/8 bg-white/[0.03] hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="relative h-[68px] w-[120px] shrink-0 overflow-hidden rounded-lg bg-black/50">
                    {ep.still_path ? (
                      <Image
                        src={imageUrl(ep.still_path, "w300")!}
                        alt=""
                        fill
                        sizes="120px"
                        loading="lazy"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xl">🎞️</div>
                    )}
                    {ep.runtime ? (
                      <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {formatClock(ep.runtime * 60)}
                      </span>
                    ) : null}
                    {pct > 0 && (
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                        <div className="progress-bar h-full" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span className={active ? "text-accent" : "text-muted"}>
                        {episodeLabel(ep.season_number, ep.episode_number)}
                      </span>
                      <span className="truncate">{ep.name || `Episode ${ep.episode_number}`}</span>
                    </p>
                    {ep.overview && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                        {ep.overview}
                      </p>
                    )}
                    <p className="mt-1 flex items-center gap-3 text-xs text-muted">
                      {ep.vote_average > 0 && (
                        <span className="font-semibold text-star">★ {formatRating(ep.vote_average)}</span>
                      )}
                      {pct > 0 && <span>{pct}% watched</span>}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full ${
                        active ? "bg-accent text-[#1a1206]" : "bg-white/10 text-white"
                      }`}
                      aria-hidden
                    >
                      ▶
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
