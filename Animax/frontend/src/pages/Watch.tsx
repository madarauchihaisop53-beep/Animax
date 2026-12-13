import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { VideoPlayer } from '../components/player/VideoPlayer';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Spinner, ErrorState } from '../components/ui/feedback';
import type { AnimeDetail, Episode, ProgressInfo } from '../types';

export function Watch() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const epParam = searchParams.get('ep');
  const { user } = useAuth();
  const navigate = useNavigate();

  const [anime, setAnime] = useState<AnimeDetail | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [language, setLanguage] = useState<'sub' | 'dub'>('sub');
  const [showEpisodeList, setShowEpisodeList] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const lastSavedPosition = useRef(0);
  const saveInFlight = useRef(false);

  // ------- Load anime + resolve the requested episode -------
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    (async () => {
      try {
        const response = await api.getAnimeBySlug(slug);
        if (cancelled) return;
        if (!response.ok || !response.data) {
          setLoadError('This series could not be loaded.');
          return;
        }
        const data = response.data as AnimeDetail;
        const eps = data.episodes || [];
        setAnime(data);
        setEpisodes(eps);

        let target: Episode | null = null;
        const epNum = parseInt(epParam || '0', 10);

        if (epNum > 0) {
          target = eps.find((e) => e.number === epNum) || null;
        }

        // Fall back to the user's resume point, then the first episode.
        if (!target && user) {
          try {
            const progressRes = await api.getProgress(data.id);
            if (
              !cancelled &&
              progressRes.ok &&
              progressRes.data &&
              typeof progressRes.data === 'object' &&
              'latestEpisode' in progressRes.data
            ) {
              const p = progressRes.data as ProgressInfo;
              if (p.latestEpisode > 0) {
                target = eps.find((e) => e.number === p.latestEpisode) || null;
                if (target && p.latestProgress > 0) lastSavedPosition.current = p.latestProgress;
                if (p.isCompleted) setIsCompleted(true);
              }
            }
          } catch {
            /* progress is optional for playback */
          }
        }

        if (!target && eps.length > 0) target = eps[0];
        if (cancelled) return;

        if (!target) {
          setLoadError('No episodes are available for this series yet.');
          return;
        }

        setCurrentEpisode(target);
        setLanguage(target.dubEmbedUrl && !target.subEmbedUrl ? 'dub' : 'sub');

        if (user) {
          api.addToHistory(data.id).catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load this series.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, epParam, user]);

  // ------- Progress saving (real playback events only) -------
  const persistProgress = useCallback(
    async (position: number) => {
      if (!currentEpisode || !anime || !user || saveInFlight.current) return;
      if (Math.abs(position - lastSavedPosition.current) < 12) return;
      saveInFlight.current = true;
      try {
        await api.updateProgress(anime.id, currentEpisode.id, currentEpisode.number, position, language);
        lastSavedPosition.current = position;
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1500);
      } catch {
        /* non-fatal: playback continues */
      } finally {
        saveInFlight.current = false;
      }
    },
    [currentEpisode, anime, user, language],
  );

  const handleTimeUpdate = useCallback(
    (currentTime: number) => {
      void persistProgress(currentTime);
    },
    [persistProgress],
  );

  const handleWatchingLog = useCallback(
    (currentTime: number) => {
      void persistProgress(currentTime);
    },
    [persistProgress],
  );

  // ------- Completion + auto-next -------
  const handleComplete = useCallback(async () => {
    if (!currentEpisode || !anime) return;
    setIsCompleted(true);
    if (user) {
      try {
        await api.markComplete(currentEpisode.id, anime.id);
        await api.updateProgress(anime.id, currentEpisode.id, currentEpisode.number, 0, language);
      } catch {
        /* non-fatal */
      }
    }
    const idx = episodes.findIndex((e) => e.id === currentEpisode.id);
    if (idx >= 0 && idx < episodes.length - 1) {
      navigate(`/watch/${slug}?ep=${episodes[idx + 1].number}`, { replace: true });
    }
  }, [currentEpisode, anime, episodes, navigate, slug, user, language]);

  // ------- Episode navigation -------
  const goToEpisode = (ep: Episode) => {
    setCurrentEpisode(ep);
    lastSavedPosition.current = 0;
    setIsCompleted(false);
    setShowEpisodeList(false);
    navigate(`/watch/${slug}?ep=${ep.number}`, { replace: true });
  };

  const currentIndex = currentEpisode ? episodes.findIndex((e) => e.id === currentEpisode.id) : -1;
  const prevEp = currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const nextEp = currentIndex >= 0 && currentIndex < episodes.length - 1 ? episodes[currentIndex + 1] : null;

  const toggleLanguage = () => setLanguage((prev) => (prev === 'sub' ? 'dub' : 'sub'));
  const canSub = currentEpisode ? currentEpisode.subEmbedUrl !== null || !currentEpisode.dubEmbedUrl : true;
  const canDub = currentEpisode ? currentEpisode.dubEmbedUrl !== null || !currentEpisode.subEmbedUrl : true;

  if (isLoading) return <Spinner size={48} label="Loading player…" />;

  if (loadError || !anime || !currentEpisode) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <ErrorState
          title={loadError ? 'Unable to start playback' : 'Episode not available'}
          description={loadError || 'This episode could not be loaded.'}
        />
        <div className="text-center mt-6">
          <Link to={`/anime/${slug}`} className="btn btn-secondary">Back to series</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* -------- Player column -------- */}
        <div className="flex-1 min-w-0">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link to={`/anime/${slug}`} className="btn btn-ghost btn-icon shrink-0" aria-label="Back to series">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-bold text-text-primary truncate">
                  {anime.title}
                </h1>
                <p className="text-xs sm:text-sm text-text-secondary truncate">
                  Episode {currentEpisode.number}
                  {currentEpisode.title ? ` · ${currentEpisode.title}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {savedFlash && <span className="chip chip-success hidden sm:inline-flex">Saved</span>}
              {isCompleted && <span className="chip chip-success">✓ Completed</span>}

              {/* Language toggle (SUB / DUB) */}
              <div className="flex items-center rounded-lg border border-glass-border overflow-hidden" role="group" aria-label="Audio language">
                <button
                  onClick={() => language !== 'sub' && canSub && toggleLanguage()}
                  disabled={!canSub}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                    language === 'sub' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-glass-bg-hover disabled:opacity-40'
                  }`}
                >
                  SUB
                </button>
                <button
                  onClick={() => language !== 'dub' && canDub && toggleLanguage()}
                  disabled={!canDub}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                    language === 'dub' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-glass-bg-hover disabled:opacity-40'
                  }`}
                >
                  DUB
                </button>
              </div>

              <button
                onClick={() => setShowEpisodeList((v) => !v)}
                className="btn btn-secondary btn-icon lg:hidden"
                aria-label="Episode list"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* The player */}
          <VideoPlayer
            episodeEmbedId={currentEpisode.episodeEmbedId}
            language={language}
            onTimeUpdate={handleTimeUpdate}
            onWatchingLog={handleWatchingLog}
            onComplete={handleComplete}
          />

          {/* Resume honesty note (MegaPlay has no documented seek parameter) */}
          {lastSavedPosition.current > 30 && (
            <p className="mt-3 text-xs text-text-muted">
              You previously reached {Math.floor(lastSavedPosition.current / 60)}:
              {String(Math.floor(lastSavedPosition.current % 60)).padStart(2, '0')} in this episode —
              the player starts from 00:00, and your progress keeps tracking from here.
            </p>
          )}

          {/* Prev / Next */}
          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              className="btn btn-secondary"
              disabled={!prevEp}
              onClick={() => prevEp && goToEpisode(prevEp)}
            >
              ← Previous episode
            </button>
            <button
              className="btn btn-primary"
              disabled={!nextEp}
              onClick={() => nextEp && goToEpisode(nextEp)}
            >
              Next episode →
            </button>
          </div>
        </div>

        {/* -------- Episode sidebar (desktop) / drawer (mobile) -------- */}
        <aside
          className={`${
            showEpisodeList
              ? 'fixed inset-0 z-40 bg-midnight/95 backdrop-blur-md p-4 overflow-y-auto lg:static lg:bg-transparent lg:backdrop-blur-none lg:p-0'
              : 'hidden lg:block'
          } lg:w-80 lg:shrink-0`}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-text-primary">Episodes</h2>
            <button
              onClick={() => setShowEpisodeList(false)}
              className="btn btn-ghost btn-icon lg:hidden"
              aria-label="Close episode list"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="flex flex-col gap-1.5 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1">
            {episodes.map((ep) => (
              <button
                key={ep.id || ep.number}
                onClick={() => goToEpisode(ep)}
                className={`episode-item ${ep.id === currentEpisode.id ? 'active' : ''}`}
              >
                <span className="w-9 h-9 rounded-lg bg-glass-bg text-text-primary text-sm font-display font-bold flex items-center justify-center shrink-0">
                  {ep.number}
                </span>
                <span className="flex-1 min-w-0 text-sm truncate">{ep.title || `Episode ${ep.number}`}</span>
                {ep.dubEmbedUrl && <span className="chip chip-accent !px-1.5 !py-0 !text-[0.6rem]">DUB</span>}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
