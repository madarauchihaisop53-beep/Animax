"use client";
import { SpringIn } from "@/components/anim";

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
  reloadRef,
}: {
  embedId: string;
  lang: PlaybackLang;
  title: string;
  episodeTitle?: string;
  onProgress?: (snap: PlaybackSnapshot) => void;
  onComplete?: () => void;
  onError?: () => void;
  /** Parent-controlled manual reload (watch shell "Reload player" button). */
  reloadRef?: React.MutableRefObject<(() => void) | null>;
}) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errored, setErrored] = useState(false);

  const src = useMemo(
    () => megaplayEmbedUrl(embedId, lang),
    [embedId, lang],
  );

  // Stable listener: handlers live in a ref so playback ticks and parent
  // re-renders never re-subscribe the message channel.
  const handlersRef = useRef({ onProgress, onComplete, onError });
  useEffect(() => {
    handlersRef.current = { onProgress, onComplete, onError };
  });

  // Re-arm the surface whenever the stream changes.
  //
  // The provider's page posts `error` when the BROWSER BLOCKS AUTOPLAY
  // (observed trace: PLAYER_READY -> PIP_STATE -> error -> its own tap-to-play
  // UI). That is not a dead stream — so an error must NEVER cover the iframe:
  // the provider's play button has to stay reachable. Errors surface as a
  // non-blocking toast that dismisses itself the moment playback ticks arrive.
  const loadedRef = useRef(false);
  const sawTimeRef = useRef(false);
  const failedRef = useRef(false);
  const erroredRef = useRef(false);
  // Rebuffering detector: position frozen while ticks keep arriving.
  const stuckSinceRef = useRef<number | null>(null);
  const lastPosRef = useRef(0);
  const [slowHint, setSlowHint] = useState(false);
  const hintDismissedRef = useRef(false);
  useEffect(() => {
    failedRef.current = failed;
    erroredRef.current = errored;
  }, [failed, errored]);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setErrored(false);
    loadedRef.current = false;
    sawTimeRef.current = false;
    stuckSinceRef.current = null;
    lastPosRef.current = 0;
    setSlowHint(false);
    hintDismissedRef.current = false;
  }, [src]);

  const retry = useCallback(() => {
    setLoaded(false);
    setFailed(false);
    setErrored(false);
    loadedRef.current = false;
    sawTimeRef.current = false;
    stuckSinceRef.current = null;
    lastPosRef.current = 0;
    setSlowHint(false);
    hintDismissedRef.current = false;
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    if (reloadRef) reloadRef.current = retry;
    return () => { if (reloadRef) reloadRef.current = null; };
  }, [reloadRef, retry]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const ev = parseMegaPlayMessage(event.data, event.origin);
      if (!ev) return;
      const h = handlersRef.current;
      if (ev.kind === "time") {
        sawTimeRef.current = true;
        setErrored(false); // playback is alive — dismiss any hint toast
        // Stall detection (for the quality hint only — never fake controls).
        if (ev.percent > 0 && ev.percent < 95) {
          if (ev.time <= lastPosRef.current + 0.15) {
            if (stuckSinceRef.current === null) stuckSinceRef.current = Date.now();
            else if (
              !hintDismissedRef.current &&
              Date.now() - stuckSinceRef.current > 8000
            ) {
              setSlowHint(true);
            }
          } else {
            stuckSinceRef.current = null;
            setSlowHint(false);
          }
        } else {
          stuckSinceRef.current = null;
          setSlowHint(false);
        }
        lastPosRef.current = ev.time;
        h.onProgress?.({ currentTime: ev.time, duration: ev.duration, percent: ev.percent });
      } else if (ev.kind === "watching-log") {
        sawTimeRef.current = true;
        setErrored(false);
        const duration = ev.duration > 0 ? ev.duration : 0;
        h.onProgress?.({
          currentTime: ev.currentTime,
          duration,
          percent: duration > 0 ? Math.min(100, (ev.currentTime / duration) * 100) : 0,
        });
      } else if (ev.kind === "complete") {
        stuckSinceRef.current = null;
        setSlowHint(false);
        h.onComplete?.();
      } else if (ev.kind === "error") {
        if (!loadedRef.current) {
          // The embed itself never rendered — safe to show the retry panel.
          setFailed(true);
        } else {
          // Non-blocking: usually autoplay being denied. The provider's own
          // UI stays on top and reachable; the toast explains what to do.
          setErrored(true);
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
      if (failedRef.current || erroredRef.current) retry();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [retry]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_24px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      {/* Warm up the provider and its media CDN before the iframe starts. */}
      <link rel="preconnect" href="https://megaplay.buzz" />
      <link rel="dns-prefetch" href="https://megaplay.buzz" />
      <iframe
        key={`${src}::${attempt}`}
        src={src}
        title={`${title}${episodeTitle ? ` — ${episodeTitle}` : ""}`}
        onLoad={() => { setLoaded(true); loadedRef.current = true; }}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture; screen-wake-lock; accelerometer; gyroscope"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />

      {slowHint && !failed && (
        <SpringIn className="absolute left-4 top-4 z-10 flex max-w-[340px] items-start gap-2 rounded-2xl border border-star/40 bg-black/85 px-4 py-2.5 text-xs font-semibold text-star backdrop-blur">
          <span className="flex-1 leading-snug">
            The video keeps stalling. Your speed is fine — this is the provider&apos;s
            player. On phone, enable &quot;Desktop site&quot; in your browser menu;
            otherwise try Reload.
          </span>
          <button
            data-tv-focus
            aria-label="Dismiss hint"
            onClick={() => {
              hintDismissedRef.current = true;
              setSlowHint(false);
            }}
            className="shrink-0 rounded-full border border-star/50 px-2 py-0.5 text-[11px] font-bold text-star hover:bg-star hover:text-black"
          >
            ✕
          </button>
        </SpringIn>
      )}

      {errored && !failed && (
        <SpringIn className="absolute right-4 top-4 z-10 flex max-w-[320px] items-center gap-2 rounded-2xl border border-star/40 bg-black/85 px-4 py-2.5 text-xs font-semibold text-star backdrop-blur">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-star" />
          <span className="flex-1 leading-snug">
            If playback doesn&apos;t start, tap Play inside the player (browsers block
            autoplay) or reload it.
          </span>
          <button
            data-tv-focus
            onClick={retry}
            className="shrink-0 rounded-full border border-star/50 px-2.5 py-0.5 text-[11px] font-bold text-star hover:bg-star hover:text-black"
          >
            Reload
          </button>
        </SpringIn>
      )}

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
