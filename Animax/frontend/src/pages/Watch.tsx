import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { VideoPlayer } from '../components/player/VideoPlayer';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { AnimeDetail, Episode } from '../types';

interface ProgressData {
  latestEpisode: number;
  episodes: { episodeNumber: number; playbackPosition: number }[];
  latestProgress: number;
  isCompleted: boolean;
}

export function Watch() {
  const { slug } = useParams<{ slug: string }>();
  const [epParam] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [anime, setAnime] = useState<AnimeDetail | null>(null);
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState<'sub' | 'dub'>('sub');
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [showEpisodeList, setShowEpisodeList] = useState(false);
  
  // Progress tracking
  const [lastSavedPosition, setLastSavedPosition] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  
  // Load anime and episodes
  useEffect(() => {
    const loadAnime = async () => {
      if (!slug) return;

      try {
        const response = await api.getAnimeBySlug(slug);
        if (response.ok && response.data) {
          const data = response.data as AnimeDetail;
          setAnime(data);
          setEpisodes(data.episodes || []);

          // Find the episode to play
          let targetEpisode: Episode | null = null;

          // If episode number specified in URL
          const epNum = parseInt(epParam.get('ep') || '0', 10);
          if (epNum > 0) {
            targetEpisode = data.episodes?.find(e => e.number === epNum) || null;
          }

          // If no episode specified, try to resume from progress
          if (!targetEpisode && user) {
            try {
              const progressRes = await api.getProgress(data.id);
              if (progressRes.ok && progressRes.data && typeof progressRes.data === 'object' && 'latestEpisode' in progressRes.data) {
                const pData = progressRes.data as ProgressData;
                
                if (pData.latestEpisode > 0) {
                  // Find the episode with the latest progress
                  const latestEpNum = pData.latestEpisode;
                  targetEpisode = data.episodes?.find(e => e.number === latestEpNum) || null;
                  
                  if (targetEpisode && pData.latestProgress > 0) {
                    setLastSavedPosition(pData.latestProgress);
                  }
                  
                  if (pData.isCompleted && targetEpisode) {
                    setIsCompleted(true);
                  }
                }
              }
            } catch (err) {
              console.error('Failed to get progress:', err);
            }
          }

          // Default to first episode if nothing found
          if (!targetEpisode && data.episodes && data.episodes.length > 0) {
            targetEpisode = data.episodes[0];
          }

          setCurrentEpisode(targetEpisode);

          // Determine available language
          if (targetEpisode) {
            if (targetEpisode.dubEmbedUrl && !targetEpisode.subEmbedUrl) {
              setSelectedLanguage('dub');
            } else if (targetEpisode.subEmbedUrl && !targetEpisode.dubEmbedUrl) {
              setSelectedLanguage('sub');
            }
          }
        }
      } catch (error) {
        console.error('Failed to load anime:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnime();
  }, [slug, epParam, user]);

  // Handle time updates
  const handleTimeUpdate = useCallback(() => {
    // Progress is tracked via watching-log
  }, []);

  // Handle completion
  const handleComplete = useCallback(async () => {
    if (!currentEpisode || !anime) return;

    setIsCompleted(true);
    await api.markComplete(currentEpisode.id, anime.id);

    // Navigate to next episode
    const currentIndex = episodes.findIndex(e => e.id === currentEpisode.id);
    if (currentIndex < episodes.length - 1) {
      navigate(`/watch/${slug}/ep/${episodes[currentIndex + 1].number}`);
    } else {
      navigate('/catalog');
    }
  }, [currentEpisode, anime, episodes, navigate]);

  // Handle watching log (called periodically)
  const handleWatchingLog = useCallback(async (currentTime: number) => {
    if (!currentEpisode || !anime || !user) return;

    // Save progress periodically
    if (Math.abs(currentTime - lastSavedPosition) >= 30) {
      try {
        await api.updateProgress(
          anime.id,
          currentEpisode.id,
          currentEpisode.number,
          currentTime,
          selectedLanguage
        );
        setLastSavedPosition(currentTime);
      } catch (err) {
        console.error('Failed to save progress:', err);
      }
    }
  }, [currentEpisode, anime, user, selectedLanguage, lastSavedPosition]);

  // Handle episode change
  const handleEpisodeChange = (episode: Episode) => {
    if (!anime) return;

    setCurrentEpisode(episode);
    setLastSavedPosition(0);
    setIsCompleted(false);
    
    // Update URL
    navigate(`/watch/${slug}/ep/${episode.number}`, { replace: true });
  };

  // Toggle language
  const toggleLanguage = () => {
    setSelectedLanguage(prev => prev === 'sub' ? 'dub' : 'sub');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-midnight flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-text-secondary">Loading video...</p>
        </div>
      </div>
    );
  }

  if (!anime || !currentEpisode) {
    return (
      <div className="min-h-screen bg-midnight flex items-center justify-center">
        <div className="text-center px-4">
          <svg
            viewBox="0 0 24 24"
            className="w-16 h-16 mx-auto mb-4 text-text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <path d="M14 2v6h6M12 18v-6M9 15h6" />
          </svg>
          <h2 className="text-xl font-display font-semibold text-text-primary mb-2">
            Episode Not Available
          </h2>
          <p className="text-text-secondary mb-4">
            This episode could not be loaded.
          </p>
          <Link to={`/anime/${slug}`} className="btn btn-primary">
            Back to Anime
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-midnight flex flex-col">
      {/* Header */}
      <header className="glass-strong fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowEpisodeList(!showEpisodeList)}
                className="btn btn-ghost btn-icon"
                aria-label="Episode list"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              
              <Link
                to={`/anime/${slug}`}
                className="flex items-center gap-3"
              >
                <img
                  src={anime.posterUrl || 'https://via.placeholder.com/40x60?text=No+Image'}
                  alt=""
                  className="w-10 h-14 rounded object-cover hidden sm:block"
                />
                <div>
                  <h1 className="font-display font-bold text-text-primary text-sm sm:text-base truncate max-w-48">
                    {anime.title}
                  </h1>
                  <p className="text-xs text-text-secondary truncate max-w-48">
                    Episode {currentEpisode.number}: {currentEpisode.title || 'Untitled'}
                  </p>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {/* Language Toggle */}
              <button
                onClick={toggleLanguage}
                className={`px-3 py-1.5 text-sm rounded-lg transition-all ${
                  selectedLanguage === 'sub'
                    ? 'bg-accent text-white'
                    : 'bg-glass-bg text-text-secondary hover:bg-glass-bg-hover'
                }`}
              >
                {selectedLanguage === 'sub' ? 'SUB' : 'DUB'}
              </button>

              {/* Completion Badge */}
              {isCompleted && (
                <span className="px-2 py-1 text-xs rounded-full bg-success/20 text-success font-medium">
                  ✓ Completed
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Episode List Sidebar (Mobile friendly) */}
      {showEpisodeList && (
        <div className="fixed inset-0 z-40 bg-midnight/95 backdrop-blur-sm lg:static lg:flex lg:w-80 lg:shrink-0">
          <div className="flex flex-col lg:h-full">
            <div className="p-4 border-b border-glass-border">
              <h2 className="font-display font-bold text-text-primary">Episodes</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex flex-col gap-2">
                {episodes.map((episode) => (
                  <button
                    key={episode.id}
                    onClick={() => handleEpisodeChange(episode)}
                    className={`w-full text-left p-3 rounded-xl transition-all group ${
                      episode.id === currentEpisode.id
                        ? 'bg-accent/20 border-2 border-accent'
                        : 'bg-glass-bg border border-glass-border hover:bg-glass-bg-hover'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-ocean flex items-center justify-center text-accent font-bold">
                        {episode.number}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary truncate">
                          {episode.title || `Episode ${episode.number}`}
                        </p>
                        <p className="text-xs text-text-muted">
                          {episode.subEmbedUrl ? 'SUB' : 'N/A'}
                          {episode.dubEmbedUrl && ` • DUB`}
                        </p>
                      </div>
                      {episode.id === currentEpisode.id && (
                        <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* Mobile close button */}
          <button
            onClick={() => setShowEpisodeList(false)}
            className="lg:hidden absolute top-4 right-4 btn btn-ghost btn-icon"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row pt-14 pb-8">
        {/* Video Player */}
        <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
          <div className="w-full max-w-4xl">
            <VideoPlayer
              episodeEmbedId={currentEpisode.episodeEmbedId}
              language={selectedLanguage}
              onTimeUpdate={handleTimeUpdate}
              onComplete={handleComplete}
              onWatchingLog={handleWatchingLog}
            />
          </div>
        </div>

        {/* Episode Info Sidebar (Desktop) */}
        <div className="hidden lg:flex lg:flex-col lg:w-80 lg:shrink-0 lg:border-l lg:border-glass-border lg:bg-deep-navy lg:rounded-r-2xl lg:p-6">
          <h3 className="font-display font-bold text-text-primary mb-4">
            Episodes ({episodes.length})
          </h3>
          
          <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
            {episodes.map((episode) => (
              <button
                key={episode.id}
                onClick={() => handleEpisodeChange(episode)}
                className={`w-full text-left p-3 rounded-xl transition-all group ${
                  episode.id === currentEpisode.id
                    ? 'bg-accent/20 border-2 border-accent rounded-xl'
                    : 'bg-glass-bg border border-glass-border hover:bg-glass-bg-hover rounded-xl'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-ocean flex items-center justify-center text-accent font-bold text-sm">
                    {episode.number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary text-sm truncate">
                      {episode.title || `Episode ${episode.number}`}
                    </p>
                    <div className="flex gap-1 mt-0.5">
                      {episode.subEmbedUrl && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent">SUB</span>
                      )}
                      {episode.dubEmbedUrl && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-silver/20 text-silver">DUB</span>
                      )}
                    </div>
                  </div>
                  {episode.id === currentEpisode.id && (
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
