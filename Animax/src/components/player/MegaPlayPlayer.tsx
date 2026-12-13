"use client";

/**
 * MegaPlay player surface.
 *
 * The embed is a cross-origin iframe (hotlink protection: embed only). All
 * progress data comes from the player's documented postMessage events —
 * time / watching-log / complete / error. There are no fake controls: nothing
 * here changes state without the player actually doing it.
 *
 * Docs: https://megaplay.buzz/api#player-events
 */

import { useEffect, useMemo, useState } from "react";
import { megaplayEmbedUrl, parseMegaPlayMessage, type PlaybackLang } from "@/lib/megaplay";
import type { AnikotoEpisode } from "@/lib/anikoto";

export interface PlaybackSnapshot {
  currentTime: number;
  duration: number;
  percent: number;
}

export function MegaPlayPlayer({
  episode,
  lang,
  title,
  episodeTitle,
  onProgress,
  onComplete,
  onError,
}: {
  episode: AnikotoEpisode;
  lang: PlaybackLang;
  title: string;
  episodeTitle?: string;
  onProgress?: (snap: PlaybackSnapshot) => void;
  onComplete?: () => void;
  onError?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const src = useMemo(
    () => megaplayEmbedUrl(episode.episode_embed_id, lang),
    [episode.episode_embed_id, lang],
  );

  // Re-arm the surface whenever the stream changes.
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const ev = parseMegaPlayMessage(event.data, event.origin);
      if (!ev) return;
      if (ev.kind === "time") {
        onProgress?.({ currentTime: ev.time, duration: ev.duration, percent: ev.percent });
      } else if (ev.kind === "watching-log") {
        const duration = ev.duration > 0 ? ev.duration : 0;
        onProgress?.({
          currentTime: ev.currentTime,
          duration,
          percent: duration > 0 ? Math.min(100, (ev.currentTime / duration) * 100) : 0,
        });
      } else if (ev.kind === "complete") {
        onComplete?.();
      } else if (ev.kind === "error") {
        setFailed(true);
        onError?.();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onProgress, onComplete, onError]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_24px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      <iframe
        key={src}
        src={src}
        title={`${title}${episodeTitle ? ` — ${episodeTitle}` : ""}`}
        onLoad={() => setLoaded(true)}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture; screen-wake-lock"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />

      {!loaded && !failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black">
          <span className="h-12 w-12 animate-spin rounded-full border-[3px] border-white/15 border-t-accent" />
          <p className="text-zinc-300">Loading player…</p>
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
          <p className="text-lg font-semibold text-white">Playback error</p>
          <p className="max-w-md text-sm text-zinc-400">
            The player reported a problem loading this stream. Try the other language
            version, another episode, or reload the page.
          </p>
        </div>
      )}
    </div>
  );
}
