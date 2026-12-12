import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AnimeCard, AnimeCardGrid } from '../components/anime/AnimeCard';
import type { AnimeBrief } from '../types';
import api from '../services/api';

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural'];

function LoadingGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {Array.from({ length: 24 }).map((_, i) => (
        <div key={i} className="skeleton aspect-[2/3] rounded-xl" />
      ))}
    </div>
  );
}

export function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [animeList, setAnimeList] = useState<AnimeBrief[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const genreFilter = searchParams.get('genre') || '';
  const sortFilter = searchParams.get('sort') || '';
  const seasonFilter = searchParams.get('season') || '';
  const searchQuery = searchParams.get('q') || '';

  useEffect(() => {
    const loadAnime = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: currentPage.toString(),
          per_page: '24',
        });

        if (genreFilter) params.set('genre', genreFilter);
        if (sortFilter) params.set('sort', sortFilter);
        if (seasonFilter) params.set('season', seasonFilter);

        const response = await api.getRecentAnime(currentPage, 24);
        setAnimeList((response.data || []) as AnimeBrief[]);
        setPagination(response.pagination);
      } catch (error) {
        console.error('Failed to load catalog:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnime();
  }, [currentPage, genreFilter, sortFilter, seasonFilter]);

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page'); // Reset to page 1 on filter change
    setSearchParams(params);
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    setSearchParams(params);
    setCurrentPage(1);
  };

  const hasFilters = genreFilter || sortFilter || seasonFilter;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-text-primary">
            {searchQuery ? `Results for "${searchQuery}"` : 'Anime Catalog'}
          </h1>
          <p className="text-text-secondary mt-1">
            {pagination?.total?.toLocaleString() || '0'} anime available
          </p>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input w-auto min-w-[140px]"
            value={sortFilter}
            onChange={(e) => handleFilterChange('sort', e.target.value)}
          >
            <option value="">Sort By</option>
            <option value="trending">Trending</option>
            <option value="popular">Most Popular</option>
            <option value="recent">Recently Updated</option>
            <option value="score">Highest Rated</option>
          </select>

          <div className="relative">
            <select
              className="input w-auto min-w-[160px]"
              value={seasonFilter}
              onChange={(e) => handleFilterChange('season', e.target.value)}
            >
              <option value="">All Seasons</option>
              <option value="winter">Winter</option>
              <option value="spring">Spring</option>
              <option value="summer">Summer</option>
              <option value="fall">Fall</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active Filters */}
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-sm text-text-secondary">Filters active:</span>
          {genreFilter && (
            <span className="flex items-center gap-1 px-3 py-1 text-sm rounded-full bg-accent/20 text-accent">
              Genre: {genreFilter}
              <button
                onClick={() => handleFilterChange('genre', '')}
                className="hover:text-accent/80"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
          {sortFilter && (
            <span className="flex items-center gap-1 px-3 py-1 text-sm rounded-full bg-silver/20 text-text-secondary capitalize">
              Sort: {sortFilter}
              <button
                onClick={() => handleFilterChange('sort', '')}
                className="hover:text-text-primary"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
          {seasonFilter && (
            <span className="flex items-center gap-1 px-3 py-1 text-sm rounded-full bg-silver/20 text-text-secondary capitalize">
              Season: {seasonFilter}
              <button
                onClick={() => handleFilterChange('season', '')}
                className="hover:text-text-primary"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
          <button
            onClick={clearAllFilters}
            className="text-sm text-accent hover:underline ml-2"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Genre Quick Filters */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {GENRES.slice(0, 8).map((genre) => (
            <button
              key={genre}
              onClick={() => handleFilterChange('genre', genre === genreFilter ? '' : genre)}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${
                genre === genreFilter
                  ? 'bg-accent text-white'
                  : 'glass-hover text-text-secondary hover:text-text-primary'
              }`}
            >
              {genre}
            </button>
          ))}
          <button
            onClick={() => handleFilterChange('genre', genreFilter ? '' : 'Action')}
            className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${
              'Action' === genreFilter
                ? 'bg-accent text-white'
                : 'glass-hover text-text-secondary hover:text-text-primary'
            }`}
          >
            + More
          </button>
        </div>
      </div>

      {/* Anime Grid */}
      {isLoading ? (
        <LoadingGrid />
      ) : animeList.length === 0 ? (
        <div className="text-center py-16">
          <div className="glass-panel inline-flex p-4 mb-6">
            <svg
              viewBox="0 0 24 24"
              className="w-16 h-16 mx-auto mb-4 text-text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M16 16s-1.5-2-4-2-4 2-4 2M9 9V5a1 1 0 011-1h2a1 1 0 011 1v4" />
              <path d="M5 14a7 7 0 0114 0v2" />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold text-text-primary mb-2">
            No anime found
          </h3>
          <p className="text-text-secondary max-w-md mx-auto mb-6">
            Try adjusting your filters or search for something specific.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={clearAllFilters}
              className="btn btn-primary"
            >
              Clear Filters
            </button>
            <Link to="/catalog" className="btn btn-secondary">
              Browse All
            </Link>
          </div>
        </div>
      ) : (
        <>
          <AnimeCardGrid className="stagger-children">
            {animeList.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </AnimeCardGrid>

          {/* Pagination */}
          {pagination?.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12 mb-8">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary flex items-center gap-1"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: pagination?.total_pages || 1 }, (_, i) => i + 1)
                  .filter((page) => {
                    if (page === 1 || page === (pagination?.total_pages || 1) || Math.abs(page - currentPage) <= 2) {
                      return true;
                    }
                    return false;
                  })
                  .map((page, idx, arr) => (
                    <span key={page} style={{ marginLeft: idx > 0 && arr[idx - 1] !== page - 1 ? '0.5rem' : '0' }}>
                      {page === currentPage ? (
                        <span className="px-3 py-1 text-sm font-medium rounded-full bg-accent text-white">
                          {page}
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setCurrentPage(page);
                            const params = new URLSearchParams(searchParams);
                            params.set('page', page.toString());
                            setSearchParams(params);
                          }}
                          className="px-3 py-1 text-sm font-medium rounded-full hover:bg-glass-bg-hover transition-colors text-text-secondary"
                        >
                          {page}
                        </button>
                      )}
                    </span>
                  ))
                }
              </div>

              <button
                onClick={() => {
                  const nextPage = Math.min(pagination?.total_pages || 1, currentPage + 1);
                  if (nextPage > currentPage) {
                    setCurrentPage(nextPage);
                    const params = new URLSearchParams(searchParams);
                    params.set('page', nextPage.toString());
                    setSearchParams(params);
                  }
                }}
                disabled={currentPage === (pagination?.total_pages || 1)}
                className="btn btn-secondary flex items-center gap-1"
              >
                Next
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
