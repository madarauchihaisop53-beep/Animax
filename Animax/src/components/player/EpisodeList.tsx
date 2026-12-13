"use client";

/**
 * Episode selector for the watch page and series detail (remote-friendly).
 * Anikoto series have a flat episode list; watched progress comes from
 * localStorage (real playback callbacks only).
 */

import { useMemo, useState } from "react";
import { useSyncExternalStore } from "react";
import type { AnikotoEpisode } from "@/lib/anikoto";
import {
  LIBRARY_CHANGED_EVENT,
  getRawProgress,
  getProgress,
  progressKey,
} from "@/lib/storage";
import { episodeLabel, episodeDisplayTitle } from "@/lib/format";

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

const PAGE_SIZE = 50;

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
  const [limit, setLimit] = useState(PAGE_SIZE);
  const sorted = useMemo(
    () => [...episodes].sort((a, b) => a.number - b.number),
    [episodes],
  );
  const visible = sorted.slice(0, limit);
  const remaining = sorted.length - visible.length;

  return (
    <div className="flex flex-col gap-3 pb-2" key={raw}>
      <ul className="flex flex-col gap-2">
        {visible.map((ep) => {
          const active = ep.number === currentEpisode;
          const progress = getProgress(progressKey({ id: seriesId, episode: ep.number }));
          const pct = progress && !progress.ended ? Math.round(progress.percent) : progress?.ended ? 100 : 0;
          const { title, generic } = episodeDisplayTitle(ep.title, ep.number);
          const hasStream = Boolean(ep.embed_url?.sub || ep.embed_url?.dub);
          return (
            <li key={ep.id}>
              <button
                data-tv-focus
                onClick={() => onPlay(ep.number)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? "border-accent/70 bg-accent/10"
                    : "border-white/8 bg-white/[0.03] hover:bg-white/[0.07]"
                } ${hasStream ? "" : "opacity-60"}`}
              >
                <div className="flex h-[52px] w-[64px] shrink-0 flex-col items-center justify-center rounded-lg bg-black/50">
                  <span className={`text-lg font-bold ${active ? "text-accent" : "text-white"}`}>
                    {ep.number}
                  </span>
                  {pct > 0 && <span className="text-[10px] text-zinc-400">{pct}%</span>}
                </div>
                <div className="min-w-0 flex-1">
                  {generic ? (
                    <p className={`text-sm font-semibold ${active ? "text-accent" : "text-white"}`}>
                      {title}
                    </p>
                  ) : (
                    <>
                      <p className={`text-[11px] font-semibold uppercase tracking-wide ${active ? "text-accent" : "text-zinc-400"}`}>
                        {episodeLabel(ep.number)}
                      </p>
                      <p className={`truncate text-sm font-semibold ${active ? "text-accent" : "text-white"}`}>
                        {title}
                      </p>
                    </>
                  )}
                  {pct > 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div className="progress-bar h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  {!hasStream && (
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
      {remaining > 0 && (
        <button
          data-tv-focus
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="mx-auto rounded-full border border-white/12 bg-white/[0.04] px-6 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.09]"
        >
          Show {Math.min(remaining, PAGE_SIZE)} more{remaining > PAGE_SIZE ? ` (${remaining} left)` : ""}
        </button>
      )}
    </div>
  );
}
