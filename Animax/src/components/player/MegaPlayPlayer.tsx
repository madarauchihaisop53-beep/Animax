"use client";

/**
 * MegaPlay player surface.
 *
 * The embed is a cross-origin iframe (hotlink protection: embed only). All
 * playback data comes from the player's documented postMessage events —
 * time / watching-log / complete / error. There are no fake controls: nothing
 * here changes state without the player actually doing it.
 *
 * Docs: https://megaplay.buzz/api#player-events
 *
 * Buffering notes (audited 2026-12-13): the video element, HLS engine and
 * segment fetching live inside the provider's page — this file controls the
 * embed around it: ONE iframe per stream (keyed, never re-created while the
 * stream is unchanged), a single message listener for the lifetime of the
 * stream, preconnects to the provider + its CDN, and recoverable errors
 * (one silent auto-re-arm, manual retry, auto-recovery when the browser
 * comes back online).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { megaplayEmbedUrl, parseMegaPlayMessage, type PlaybackLang } from "@/lib/megaplay";

export interface PlaybackSnapshot {
  currentTime: number;
  duration: number;
  percent: number;
}

export function MegaPlayPlayer({
  embedId,
  lang,
  title,
  episodeTitle,
  onProgress,
  onComplete,
  onError,
}: {
  embedId: string;
  lang: PlaybackLang;
  title: string;
  episodeTitle?: string;
  onProgress?: (snap: PlaybackSnapshot) => void;
  onComplete?: () => void;
  onError?: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const src = useMemo(
    () => megaplayEmbedUrl(embedId, lang),
    [embedId, lang],
  );

  // Stable listener: handlers live in a ref so playback ticks and parent
  // re-renders never re-subscribe the message channel.
  const handlersRef = useRef({ onProgress, onComplete, onError });
  handlersRef.current = { onProgress, onComplete, onError };

  // Re-arm the surface whenever the stream changes.
  const autoRetriedRef = useRef(false);
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    autoRetriedRef.current = false;
  }, [src]);

  const retry = useCallback(() => {
    setLoaded(false);
    setFailed(false);
    autoRetriedRef.current = false;
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const ev = parseMegaPlayMessage(event.data, event.origin);
      if (!ev) return;
      const h = handlersRef.current;
      if (ev.kind === "time") {
        h.onProgress?.({ currentTime: ev.time, duration: ev.duration, percent: ev.percent });
      } else if (ev.kind === "watching-log") {
        const duration = ev.duration > 0 ? ev.duration : 0;
        h.onProgress?.({
          currentTime: ev.currentTime,
          duration,
          percent: duration > 0 ? Math.min(100, (ev.currentTime / duration) * 100) : 0,
        });
      } else if (ev.kind === "complete") {
        h.onComplete?.();
      } else if (ev.kind === "error") {
        // Recoverable: re-arm once silently per stream before surfacing.
        if (!autoRetriedRef.current) {
          autoRetriedRef.current = true;
          setAttempt((a) => a + 1);
        } else {
          setFailed(true);
        }
        h.onError?.();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Network recovery: when connectivity returns after a failure, retry once.
  useEffect(() => {
    const onOnline = () => {
      setFailed((f) => {
        if (f) {
          autoRetriedRef.current = false;
          setAttempt((a) => a + 1);
          setLoaded(false);
          return false;
        }
        return f;
      });
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_24px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      {/* Warm up the provider and its media CDN before the iframe starts. */}
      <link rel="preconnect" href="https://megaplay.buzz" crossOrigin="anonymous" />
      <link rel="dns-prefetch" href="https://megaplay.buzz" />
      <iframe
        key={`${src}::${attempt}`}
        src={src}
        title={`${title}${episodeTitle ? ` — ${episodeTitle}` : ""}`}
        onLoad={() => setLoaded(true)}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture; screen-wake-lock; accelerometer; gyroscope"
        allowFullScreen
        referrerPolicy="origin"
        className="absolute inset-0 h-full w-full border-0"
      />

      {!loaded && !failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black">
          <span className="h-12 w-12 animate-spin rounded-full border-[3px] border-line border-t-accent" />
          <p className="text-muted">Loading player…</p>
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
          <p className="text-lg font-semibold text-white">Playback interrupted</p>
          <p className="max-w-md text-sm text-muted">
            The stream stopped responding. This is usually temporary — retry, or try
            the other language version.
          </p>
          <button
            data-tv-focus
            onClick={retry}
            className="app-button btn-gradient mt-1 px-7 py-2.5 text-sm"
          >
            <span aria-hidden>↻</span> Retry player
          </button>
        </div>
      )}
    </div>
  );
}
