import { useEffect, useRef, useState, useCallback } from 'react';

interface VideoPlayerProps {
  episodeEmbedId: string;
  language: 'sub' | 'dub';
  onTimeUpdate?: (currentTime: number, duration: number, percent: number) => void;
  onComplete?: () => void;
  onError?: (error: string) => void;
  onWatchingLog?: (currentTime: number, duration: number) => void;
}

/**
 * MegaPlay embed player.
 *
 * Design decisions (deliberate):
 * - NO sandbox attribute: MegaPlay's documented embed example is a bare
 *   <iframe allowfullscreen>, and the player detects any sandbox and refuses
 *   to run. Permissions come from the `allow` Permissions-Policy instead.
 * - NO custom play/pause/seek controls: an iframe embed cannot be driven that
 *   way, and displaying controls that only mutate React state is dishonest.
 *   The embed ships its own native controls; this wrapper keeps only what is
 *   genuinely ours — fullscreen and a display-only progress line fed by the
 *   player's real postMessage events.
 */
export function VideoPlayer({
  episodeEmbedId,
  language,
  onTimeUpdate,
  onComplete,
  onError,
  onWatchingLog,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [embedKey, setEmbedKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const embedUrl = `https://megaplay.buzz/stream/s-2/${episodeEmbedId}/${language}`;

  // Reset visual state when the source changes.
  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);
  }, [episodeEmbedId, language, embedKey]);

  // Safety net: never leave the spinner up forever if the provider is slow.
  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 12000);
    return () => clearTimeout(t);
  }, [embedKey, episodeEmbedId, language]);

  // Listen to the player's postMessage events (verified shapes: the provider
  // emits {event: 'time'|'complete'|'error'|'watching-log', ...}; tolerate the
  // {type:'watching-log'} and {channel:'megacloud'} variants as well).
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        const host = new URL(event.origin).hostname;
        if (host !== 'megaplay.buzz' && host !== 'www.megaplay.buzz') return;
      } catch {
        return;
      }

      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;

      // First sign of player life → clear the loading veil.
      setIsLoading(false);

      const kind = data.event || data.type;

      if (kind === 'time') {
        const t = Number(data.time ?? data.currentTime ?? 0);
        const d = Number(data.duration ?? 0);
        setCurrentTime(t);
        if (d > 0) setDuration(d);
        onTimeUpdate?.(t, d, d > 0 ? Math.min(1, t / d) : 0);
      } else if (kind === 'watching-log' || data.channel === 'megacloud') {
        const t = Number(data.currentTime ?? data.time ?? 0);
        const d = Number(data.duration ?? 0);
        if (d > 0) setDuration(d);
        onWatchingLog?.(t, d);
      } else if (kind === 'complete') {
        onComplete?.();
      } else if (kind === 'error') {
        setHasError(true);
        onError?.(typeof data.error === 'string' ? data.error : 'Playback error');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onTimeUpdate, onComplete, onError, onWatchingLog]);

  // Fullscreen (real — operates on our container, which includes the embed).
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      container.requestFullscreen().catch(() => {});
    }
  }, []);

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  };

  const percent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div ref={containerRef} className={`player-frame-wrap ${isFullscreen ? 'rounded-none border-0' : ''}`}>
      {/* The embed — intentionally unsandboxed (MegaPlay requirement). */}
      <iframe
        key={`${episodeEmbedId}-${language}-${embedKey}`}
        id="animax-player"
        src={embedUrl}
        title="Anime Player"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
      />

      {/* Loading veil — clears on first player message, iframe load, or timeout */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#05070f]">
          <div className="loading-spinner w-11 h-11" />
          <p className="text-sm text-text-secondary">Preparing your stream…</p>
        </div>
      )}

      {/* Error state — honest, with a real retry (fresh embed load) */}
      {hasError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#05070f]/95 px-6">
          <div className="text-center max-w-sm">
            <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="font-display text-lg font-semibold text-text-primary">Playback interrupted</h3>
            <p className="mt-2 text-sm text-text-secondary">
              The stream reported an error. This can happen when an episode's source is unavailable for your chosen language.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                onClick={() => { setHasError(false); setIsLoading(true); setEmbedKey((k) => k + 1); }}
                className="btn btn-primary"
              >
                Retry stream
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Display-only progress strip — reflects real playback events.
          Controls live inside the embed itself. */}
      {!isFullscreen && (
        <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-3 pt-8 bg-gradient-to-t from-[#05070f] via-[#05070f]/60 to-transparent pointer-events-none">
          <div className="progress-track mb-2">
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary tabular-nums">
              {formatTime(currentTime)}{duration > 0 ? ` / ${formatTime(duration)}` : ''}
            </span>
            <button
              onClick={toggleFullscreen}
              className="btn btn-secondary btn-icon !w-9 !h-9 pointer-events-auto"
              aria-label="Toggle fullscreen"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
