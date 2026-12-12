import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { AnimeDetail } from '../types';

function LoadingState() {
  return (
    <div className="animate-pulse">
      <div className="skeleton h-4 w-1/3 mb-4" />
      <div className="skeleton h-12 w-2/3 mb-8" />
      <div className="skeleton aspect-[16/9] w-full mb-8" />
      <div className="skeleton h-4 w-1/4 mb-8" />
      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-5/6" />
          <div className="skeleton h-4 w-4/6" />
        </div>
        <div className="skeleton aspect-[2/3] rounded-xl" />
      </div>
    </div>
  );
}

export function AnimeDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user, addToWatchlist, removeFromWatchlist, checkWatchlist } = useAuth();
  const [anime, setAnime] = useState<AnimeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'episodes'>('overview');

  useEffect(() => {
    const loadAnime = async () => {
      try {
        const response = await api.getAnimeBySlug(slug!);
        if (response.ok && response.data) {
          const data = response.data as AnimeDetail;
          setAnime(data);

          // Check watchlist status for authenticated users
          if (user && data.id) {
            const watchlistCheck = await checkWatchlist(data.id);
            setIsInWatchlist(watchlistCheck);
          }
        }
      } catch (error) {
        console.error('Failed to load anime:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (slug) {
      loadAnime();
    }
  }, [slug, user]);

  const handleToggleWatchlist = async () => {
    if (!anime || !user) return;

    try {
      if (isInWatchlist) {
        await removeFromWatchlist(anime.id);
        setIsInWatchlist(false);
      } else {
        await addToWatchlist(anime.id);
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error('Failed to toggle watchlist:', error);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (!anime) {
    return (
      <div className="text-center py-16">
        <div className="glass-panel inline-flex p-4 mb-6">
          <svg
            viewBox="0 0 24 24"
            className="w-16 h-16 mx-auto text-text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M16 16s-1.5-2-4-2-4 2-4 2M9 9V5a1 1 0 011-1h2a1 1 0 011 1v4" />
            <path d="M5 14a7 7 0 0114 0v2" />
          </svg>
        </div>
        <h2 className="text-2xl font-display font-semibold text-text-primary mb-2">
          Anime not found
        </h2>
        <p className="text-text-secondary mb-4">
          The anime you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <div className="flex gap-3 justify-center">
          <Link to="/catalog" className="btn btn-primary">
            Browse Catalog
          </Link>
          <Link to="/search" className="btn btn-secondary">
            Search Anime
          </Link>
        </div>
      </div>
    );
  }

  const episodeCount = anime.episodes?.length || 0;
  const genres = anime.genres.map(g => g.name);
  const studios = anime.studios.map(s => s.name);
  const types = anime.types.map(t => t.name);
  const typeLabel = types[0]?.toLowerCase() || 'tv';
  const isMovie = types.includes('Movie');

  return (
    <div className="animate-on-scroll">
      {/* Hero Banner */}
      <section className="relative">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: anime.bannerUrl
              ? `url(${anime.bannerUrl})`
              : 'linear-gradient(135deg, var(--color-navy), var(--color-ocean))',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/90 to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-accent/3 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-text-secondary mb-6">
            <Link to="/" className="hover:text-text-primary transition-colors">Home</Link>
            <span>/</span>
            <Link to="/catalog" className="hover:text-text-primary transition-colors">Catalog</Link>
            <span>/</span>
            <span className="text-text-primary truncate max-w-xs">{anime.title}</span>
          </nav>

          {/* Title */}
          <div className="mb-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-text-primary mb-3">
              {anime.title}
            </h1>

            {anime.nativeTitle && (
              <p className="text-lg text-text-secondary">{anime.nativeTitle}</p>
            )}
          </div>

          {anime.alternativeTitle && (
            <p className="text-text-muted mb-4 text-sm max-w-2xl">
              Also known as: {anime.alternativeTitle}
            </p>
          )}

          {/* Metadata Badges */}
          <div className="flex flex-wrap gap-2.5">
            {genres.map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${genre}`}
                className="px-4 py-2 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border hover:bg-accent/20 hover:text-accent transition-all"
              >
                {genre}
              </Link>
            ))}
            <span className="px-4 py-2 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border capitalize">
              {typeLabel}
            </span>
            {anime.year && (
              <span className="px-4 py-2 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border">
                {anime.year}
              </span>
            )}
            {anime.season && (
              <span className="px-4 py-2 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border capitalize">
                {anime.season}
              </span>
            )}
            {anime.score && (
              <span className="px-4 py-2 text-sm rounded-full bg-accent/20 text-accent border border-accent/30 font-medium">
                Score: {anime.score}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-[320px_1fr] gap-8">
          {/* Left Column - Poster & Actions */}
          <div className="flex flex-col gap-6">
            {/* Poster */}
            <div className="anime-card">
              <div className="anime-card-image">
                <img
                  src={anime.posterUrl || 'https://via.placeholder.com/300x450?text=No+Image'}
                  alt={anime.title}
                />
                {/* Status indicator */}
                {anime.status === 'Currently Airing' && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/90 text-white text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    Airing
                  </div>
                )}
                <div className="anime-card-type">{isMovie ? 'Movie' : typeLabel}</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="glass-panel p-5">
              <div className="flex flex-col gap-3">
                <Link
                  to={`/watch/${anime.slug}`}
                  className="btn btn-primary w-full text-center py-3"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Watch Now
                </Link>
                <button
                  onClick={handleToggleWatchlist}
                  className={`btn w-full text-center py-3 ${
                    isInWatchlist 
                      ? 'bg-accent/10 text-accent border-accent/30 hover:bg-accent/20' 
                      : 'btn-secondary'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill={isInWatchlist ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                    <path d="M12 4v16m8-8H4" />
                  </svg>
                  {isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                </button>
              </div>
              
              {/* Quick Info */}
              <div className="mt-4 pt-4 border-t border-glass-border grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-text-muted text-xs mb-1">Episodes</div>
                  <div className="text-text-primary font-medium">{anime.episodeCount || 'Unknown'}</div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-1">Status</div>
                  <div className="text-text-primary font-medium capitalize">{anime.status || 'Unknown'}</div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-1">Year</div>
                  <div className="text-text-primary font-medium">{anime.year || 'Unknown'}</div>
                </div>
                <div>
                  <div className="text-text-muted text-xs mb-1">Source</div>
                  <div className="text-text-primary font-medium capitalize">{anime.source || 'Unknown'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Details & Episodes */}
          <div className="flex flex-col gap-6">
            {/* Tabs */}
            <div className="flex gap-1 border-b border-glass-border pb-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'overview'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('episodes')}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'episodes'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                Episodes ({episodeCount})
              </button>
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="flex flex-col gap-6 pt-2">
                {/* Synopsis */}
                <div>
                  <h3 className="text-lg font-display font-semibold text-text-primary mb-3 flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M7 8h10M7 12h10M7 16h6" />
                    </svg>
                    Synopsis
                  </h3>
                  <div className="glass-panel p-5">
                    <p className="text-text-secondary leading-relaxed">
                      {anime.description || 'No description available for this anime.'}
                    </p>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                      </svg>
                      Status
                    </h4>
                    <p className="text-text-primary">{anime.status || 'Unknown'}</p>
                  </div>
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <path d="M14 2v6h6" />
                      </svg>
                      Episodes
                    </h4>
                    <p className="text-text-primary">
                      {anime.episodeCount || 'Unknown'} episodes
                    </p>
                  </div>
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                      </svg>
                      Source
                    </h4>
                    <p className="text-text-primary capitalize">
                      {anime.source || 'Unknown'}
                    </p>
                  </div>
                  {anime.duration && (
                    <div className="glass-panel p-4">
                      <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2 flex items-center gap-1">
                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 6v6l4 2" />
                        </svg>
                        Duration
                      </h4>
                      <p className="text-text-primary">{anime.duration} min</p>
                    </div>
                  )}
                </div>

                {/* Studios */}
                {studios.length > 0 && (
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3 flex items-center gap-1">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <path d="M9 3v18M15 9h3M15 15h3" />
                      </svg>
                      Studios
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {studios.map((studio) => (
                        <span
                          key={studio}
                          className="px-3 py-1.5 text-sm rounded-lg bg-glass-bg text-text-secondary border border-glass-border"
                        >
                          {studio}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Genres */}
                {genres.length > 1 && (
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3 flex items-center gap-1">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                      </svg>
                      Genres
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {genres.map((genre) => (
                        <Link
                          key={genre}
                          to={`/catalog?genre=${genre}`}
                          className="px-3 py-1.5 text-sm rounded-lg bg-glass-bg text-accent border border-glass-border hover:bg-accent/20 transition-colors"
                        >
                          {genre}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Episodes Tab */}
            {activeTab === 'episodes' && (
              <div className="pt-2">
                {episodeCount > 0 ? (
                  <div className="flex flex-col gap-2">
                    {anime.episodes.map((episode) => (
                      <Link
                        key={episode.id}
                        to={`/watch/${anime.slug}?ep=${episode.number}`}
                        className="flex items-center gap-4 p-4 rounded-xl glass-hover transition-all group"
                      >
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-ocean to-navy flex items-center justify-center text-accent font-bold text-xl shadow-lg shadow-ocean/20">
                          {episode.number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-text-primary truncate">
                              {episode.title || `Episode ${episode.number}`}
                            </h4>
                            {episode.subEmbedUrl && (
                              <span className="px-2 py-0.5 text-xs rounded bg-accent/20 text-accent font-medium">SUB</span>
                            )}
                            {episode.dubEmbedUrl && (
                              <span className="px-2 py-0.5 text-xs rounded bg-silver/20 text-silver font-medium">DUB</span>
                            )}
                          </div>
                          {episode.jpTitle && episode.title !== episode.jpTitle && (
                            <p className="text-xs text-text-muted mt-0.5 truncate">
                              {episode.jpTitle}
                            </p>
                          )}
                        </div>
                        <div className="text-text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="glass-panel p-8 text-center">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-12 h-12 mx-auto mb-4 text-text-muted"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                      <path d="M14 2v6h6M12 18v-6M9 15h6" />
                    </svg>
                    <p className="text-text-secondary">
                      No episodes available yet.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
