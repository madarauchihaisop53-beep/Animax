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
        <h2 className="text-2xl font-display font-semibold text-text-primary mb-2">
          Anime not found
        </h2>
        <p className="text-text-secondary mb-4">
          The anime you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link to="/catalog" className="btn btn-primary">
          Browse Catalog
        </Link>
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
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/80 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-text-secondary mb-4">
            <Link to="/" className="hover:text-text-primary transition-colors">Home</Link>
            <span>/</span>
            <Link to="/catalog" className="hover:text-text-primary transition-colors">Catalog</Link>
            <span>/</span>
            <span className="text-text-primary truncate max-w-xs">{anime.title}</span>
          </nav>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-text-primary mb-3">
            {anime.title}
          </h1>

          {anime.nativeTitle && (
            <p className="text-lg text-text-secondary mb-4">{anime.nativeTitle}</p>
          )}

          {anime.alternativeTitle && (
            <p className="text-text-muted mb-4 text-sm max-w-2xl">
              Also known as: {anime.alternativeTitle}
            </p>
          )}

          {/* Metadata Badges */}
          <div className="flex flex-wrap gap-3">
            {genres.map((genre) => (
              <span
                key={genre}
                className="px-3 py-1 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border"
              >
                {genre}
              </span>
            ))}
            <span className="px-3 py-1 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border capitalize">
              {typeLabel}
            </span>
            {anime.year && (
              <span className="px-3 py-1 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border">
                {anime.year}
              </span>
            )}
            {anime.season && (
              <span className="px-3 py-1 text-sm rounded-full bg-glass-bg text-text-secondary border border-glass-border capitalize">
                {anime.season}
              </span>
            )}
            {anime.score && (
              <span className="px-3 py-1 text-sm rounded-full bg-glass-bg text-accent border border-glass-border">
                Score: {anime.score}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-[300px_1fr] gap-8">
          {/* Poster Column */}
          <div className="flex flex-col gap-4">
            <div className="anime-card sticky top-24">
              <div className="anime-card-image">
                <img
                  src={anime.posterUrl || 'https://via.placeholder.com/300x450?text=No+Image'}
                  alt={anime.title}
                />
                <div className="anime-card-type">{isMovie ? 'Movie' : typeLabel}</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <Link
                to={`/watch/${anime.slug}`}
                className="btn btn-primary w-full text-center"
              >
                Watch Now
              </Link>
              <button
                onClick={handleToggleWatchlist}
                className={`btn w-full text-center ${isInWatchlist ? 'btn-secondary' : 'btn-secondary'}`}
              >
                {isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
              </button>
            </div>
          </div>

          {/* Info Column */}
          <div className="flex flex-col gap-6">
            {/* Tabs */}
            <div className="flex gap-1 border-b border-glass-border">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'overview'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('episodes')}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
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
              <div className="flex flex-col gap-6 pt-4">
                {/* Description */}
                <div>
                  <h3 className="text-lg font-display font-semibold text-text-primary mb-3">
                    Synopsis
                  </h3>
                  <p className="text-text-secondary leading-relaxed">
                    {anime.description || 'No description available.'}
                  </p>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                      Status
                    </h4>
                    <p className="text-text-primary">{anime.status || 'Unknown'}</p>
                  </div>
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                      Episodes
                    </h4>
                    <p className="text-text-primary">
                      {anime.episodeCount || 'Unknown'} episodes
                    </p>
                  </div>
                  <div className="glass-panel p-4">
                    <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                      Source
                    </h4>
                    <p className="text-text-primary capitalize">
                      {anime.source || 'Unknown'}
                    </p>
                  </div>
                  {anime.duration && (
                    <div className="glass-panel p-4">
                      <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                        Duration
                      </h4>
                      <p className="text-text-primary">{anime.duration} min</p>
                    </div>
                  )}
                  {studios.length > 0 && (
                    <div className="glass-panel p-4 col-span-2">
                      <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                        Studios
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {studios.map((studio) => (
                          <span
                            key={studio}
                            className="px-2 py-1 text-xs rounded bg-glass-bg text-text-secondary"
                          >
                            {studio}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {genres.length > 1 && (
                    <div className="glass-panel p-4 col-span-2">
                      <h4 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                        Genres
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {genres.map((genre) => (
                          <Link
                            key={genre}
                            to={`/catalog?genre=${genre}`}
                            className="px-2 py-1 text-xs rounded bg-glass-bg text-accent hover:bg-accent/20 transition-colors"
                          >
                            {genre}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Episodes Tab */}
            {activeTab === 'episodes' && (
              <div className="pt-4">
                {episodeCount > 0 ? (
                  <div className="flex flex-col gap-2">
                    {anime.episodes.map((episode) => (
                      <Link
                        key={episode.id}
                        to={`/watch/${anime.slug}?ep=${episode.number}`}
                        className="flex items-center gap-4 p-3 rounded-lg hover:bg-glass-bg-hover transition-colors group"
                      >
                        <div className="w-12 h-12 rounded-lg bg-ocean flex items-center justify-center text-accent font-bold text-lg">
                          {episode.number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-text-primary truncate">
                            {episode.title || `Episode ${episode.number}`}
                          </h4>
                          {episode.jpTitle && episode.title !== episode.jpTitle && (
                            <p className="text-xs text-text-muted truncate">
                              {episode.jpTitle}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-text-muted">
                            {episode.subEmbedUrl ? 'SUB' : 'N/A'}
                          </span>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {episode.subEmbedUrl && (
                              <span className="text-xs px-2 py-0.5 rounded bg-accent/20 text-accent">
                                SUB
                              </span>
                            )}
                            {episode.dubEmbedUrl && (
                              <span className="text-xs px-2 py-0.5 rounded bg-silver/20 text-silver">
                                DUB
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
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
