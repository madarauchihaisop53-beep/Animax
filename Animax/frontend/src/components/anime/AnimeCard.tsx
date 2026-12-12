import { Link } from 'react-router-dom';
import type { AnimeCardProps, AnimeBrief, AnimeDetail } from '../../types';

export function AnimeCard({ anime, isInWatchlist = false, onToggleWatchlist }: AnimeCardProps) {
  const getItemProp = (item: AnimeBrief | AnimeDetail) => {
    if ('anikotoId' in item) {
      return {
        slug: item.slug,
        title: item.title,
        poster: item.posterUrl || '',
        backgroundImage: item.bannerUrl || '',
        score: item.score || '',
        year: item.year,
        season: item.season,
        episodes: item.episodeCount || (item.episodes?.toString() || '0'),
        status: item.status,
        genres: (item as AnimeDetail).genres?.map(g => g.name) || [],
        types: (item as AnimeDetail).types?.map(t => t.name) || [],
        source: (item as AnimeDetail).source || '',
      };
    }
    return {
      slug: item.slug,
      title: item.title,
      poster: item.poster,
      backgroundImage: item.background_image,
      score: item.score,
      year: item.year,
      season: item.season,
      episodes: item.episodes,
      status: item.status,
      genres: item.terms_by_type?.genre || [],
      types: item.terms_by_type?.type || [],
      source: item.source,
    };
  };

  const prop = getItemProp(anime);
  const typeLabel = prop.types[0]?.toLowerCase() || 'tv';
  const isMovie = prop.types.includes('Movie');
  const episodeCount = prop.episodes ? parseInt(prop.episodes, 10) : 0;

  return (
    <Link
      to={`/anime/${prop.slug}`}
      className="anime-card group"
    >
      <div className="anime-card-image">
        {/* Poster Image */}
        <img
          src={prop.poster || 'https://via.placeholder.com/300x450?text=No+Image'}
          alt={prop.title}
          loading="lazy"
        />

        {/* Gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-transparent pointer-events-none" />

        {/* Status badge for airing shows */}
        {prop.status === 'Currently Airing' && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/90 text-white text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Airing
          </div>
        )}

        {/* Overlay */}
        <div className="anime-card-overlay">
          <div className="flex flex-col gap-2">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleWatchlist?.();
              }}
              className={`btn btn-sm ${isInWatchlist ? 'btn-secondary' : 'btn-primary'}`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill={isInWatchlist ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <path d="M12 4v16m8-8H4" />
              </svg>
              {isInWatchlist ? 'In List' : 'Add'}
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = `/anime/${prop.slug}?watch=1`;
              }}
              className="btn btn-primary"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              Watch
            </button>
          </div>
        </div>

        {/* Score badge */}
        {prop.score && (
          <div className="anime-card-badge">
            <span className="text-xs">Score:</span> {prop.score}
          </div>
        )}

        {/* Type badge */}
        <div className="anime-card-type">
          {isMovie ? 'Movie' : typeLabel}
        </div>

        {/* Episode count badge */}
        {episodeCount > 0 && (
          <div className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-midnight/80 backdrop-blur-sm text-text-secondary text-xs">
            {episodeCount} eps
          </div>
        )}
      </div>

      {/* Info */}
      <div className="anime-card-info">
        <div className="flex items-start justify-between gap-2">
          <h3 className="anime-card-title">{prop.title}</h3>
        </div>
        <div className="anime-card-meta">
          {prop.season && (
            <span className="capitalize">{prop.season}</span>
          )}
          {prop.year && <span>{prop.year}</span>}
          {episodeCount > 0 && (
            <span className="text-muted">• {episodeCount} eps</span>
          )}
          {prop.genres.length > 0 && (
            <span className="text-muted">• {prop.genres[0]}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function AnimeCardGrid({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-5 ${className}`}>
      {children}
    </div>
  );
}
