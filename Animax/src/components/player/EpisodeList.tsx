"use client";

/**
 * Episode selector for the watch page and series detail (remote-friendly).
 * Anikoto series have a flat episode list; watched progress comes from
 * localStorage (real playback callbacks only).
 */

import { useSyncExternalStore } from "react";
import type { AnikotoEpisode } from "@/lib/anikoto";
import {
  LIBRARY_CHANGED_EVENT,
  getRawProgress,
  getProgress,
  progressKey,
} from "@/lib/storage";
import { episodeLabel } from "@/lib/format";

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function EpisodeList({
  seriesId,
  episodes,
  currentEpisode,
  onPlay,
}: {
  seriesId: number;
  episodes: AnikotoEpisode[];
  currentEpisode?: number;
  onPlay: (episode: number) => void;
}) {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => "");
  const sorted = [...episodes].sort((a, b) => a.number - b.number);

  return (
    <div className="flex flex-col gap-4 pb-8">
      <ul className="flex flex-col gap-2" key={raw}>
        {sorted.map((ep) => {
          const active = ep.number === currentEpisode;
          const progress = getProgress(progressKey({ id: seriesId, episode: ep.number }));
          const pct = progress && !progress.ended ? Math.round(progress.percent) : progress?.ended ? 100 : 0;
          return (
            <li key={ep.id}>
              <button
                data-tv-focus
                onClick={() => onPlay(ep.number)}
                className={`flex w-full gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? "border-accent/70 bg-accent/10"
                    : "border-white/8 bg-white/[0.03] hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex h-[52px] w-[86px] shrink-0 flex-col items-center justify-center rounded-lg bg-black/50">
                  <span className={`text-lg font-bold ${active ? "text-accent" : "text-white"}`}>
                    {ep.number}
                  </span>
                  {pct > 0 && (
                    <span className="text-[10px] text-zinc-400">{pct}%</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-semibold text-white">
                    <span className={active ? "text-accent" : "text-zinc-400"}>
                      {episodeLabel(ep.number)}
                    </span>
                    <span className="truncate">{ep.title || ep.jp_title || `Episode ${ep.number}`}</span>
                  </p>
                  {pct > 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div className="progress-bar h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  {!ep.embed_url?.sub && !ep.embed_url?.dub && (
                    <p className="mt-1 text-xs text-zinc-500">No stream listed yet</p>
                  )}
                </div>
                <div className="flex items-center">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      active ? "bg-accent text-accent-ink" : "bg-white/10 text-white"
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
    </div>
  );
}
