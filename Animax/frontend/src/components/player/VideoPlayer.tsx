import { useEffect, useRef, useState, useCallback } from 'react';

interface VideoPlayerProps {
  episodeEmbedId: string;
  language: 'sub' | 'dub';
  onTimeUpdate?: (currentTime: number, duration: number, percent: number) => void;
  onComplete?: () => void;
  onError?: (error: string) => void;
  onWatchingLog?: (currentTime: number, duration: number) => void;
}

export function VideoPlayer({
  episodeEmbedId,
  language,
  onTimeUpdate,
  onComplete,
  onError,
  onWatchingLog,
}: VideoPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showControls, setShowControls] = useState(true);
  
  const lastHideTime = useRef<number>(0);
  const hideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Generate embed URL
  const getEmbedUrl = useCallback(() => {
    return `https://megaplay.buzz/stream/s-2/${episodeEmbedId}/${language}`;
  }, [episodeEmbedId, language]);

  // Handle postMessage events from the player
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Validate origin for security
      try {
        const allowedOrigins = [
          'https://megaplay.buzz',
          'https://megaplay.buzz',
        ];
        
        if (!allowedOrigins.includes(event.origin || '')) {
          console.log('Ignoring message from untrusted origin:', event.origin);
          return;
        }
      } catch {
        return;
      }

      let data = event.data;

      // Parse string messages
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }

      // Handle different event types
      if (data && typeof data === 'object') {
        // MegaPlay events
        if (data.event === 'time') {
          setCurrentTime(data.time);
          setDuration(data.duration);
          onTimeUpdate?.(data.time, data.duration, data.percent);
        }

        if (data.event === 'complete') {
          onComplete?.();
          setHasError(false);
        }

        if (data.event === 'error') {
          setHasError(true);
          onError?.(data.error || 'Playback error');
        }

        // watching-log events
        if (data.type === 'watching-log') {
          onWatchingLog?.(data.currentTime, data.duration);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onTimeUpdate, onComplete, onError, onWatchingLog]);

  // Hide controls after inactivity
  useEffect(() => {
    const handleMouseMove = () => {
      setShowControls(true);
      lastHideTime.current = Date.now();

      if (hideTimeout.current) {
        clearTimeout(hideTimeout.current);
      }

      hideTimeout.current = setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 3000);
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
      container.addEventListener('mouseenter', handleMouseMove);
      return () => {
        container.removeEventListener('mousemove', handleMouseMove);
        container.removeEventListener('mouseenter', handleMouseMove);
        if (hideTimeout.current) {
          clearTimeout(hideTimeout.current);
        }
      };
    }
  }, [isPlaying]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (event.key) {
        case ' ':
        case 'k':
          event.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          seek(currentTime - 10);
          break;
        case 'ArrowRight':
          event.preventDefault();
          seek(currentTime + 10);
          break;
        case 'f':
          event.preventDefault();
          toggleFullscreen();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const seek = (time: number) => {
    setCurrentTime(Math.max(0, Math.min(time, duration)));
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    const newTime = percent * duration;
    seek(newTime);
  };

  return (
    <div
      ref={containerRef}
      className="player-container group"
      onDoubleClick={togglePlay}
    >
      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-midnight z-10">
          <div className="loading-spinner w-12 h-12" />
        </div>
      )}

      {/* Error State */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-midnight/90 z-10">
          <div className="text-center px-4">
            <svg
              viewBox="0 0 24 24"
              className="w-16 h-16 mx-auto mb-4 text-error"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-display font-semibold text-text-primary mb-2">
              Playback Error
            </h3>
            <p className="text-text-secondary mb-4">
              Unable to load video. Please try again.
            </p>
            <button
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
              }}
              className="btn btn-primary"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Iframe */}
      <iframe
        ref={iframeRef}
        src={getEmbedUrl()}
        className="player-iframe"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-fullscreen"
        title="Anime Player"
      />

      {/* Controls Overlay */}
      <div
        className={`player-controls ${showControls ? 'show' : ''}`}
      >
        {/* Progress Bar */}
        <div
          className="mb-3 cursor-pointer"
          onClick={handleProgressClick}
        >
          <div className="h-1 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-150"
              style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>
          {/* Progress handle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-accent rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            style={{
              left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
              transform: 'translateX(-50%) translateY(-50%)',
            }}
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Play/Pause */}
            <button
              onClick={togglePlay}
              className="btn btn-icon btn-secondary"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Time */}
            <div className="text-sm text-text-secondary font-mono">
              {formatTime(currentTime)}
              <span className="text-text-muted mx-1">/</span>
              {formatTime(duration)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="btn btn-icon btn-secondary"
              aria-label="Fullscreen"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
