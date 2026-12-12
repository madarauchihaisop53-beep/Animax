import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimeCard, AnimeCardGrid } from '../components/anime/AnimeCard';
import type { AnimeBrief } from '../types';
import api from '../services/api';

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
  const [searchParams] = useSearchParams();
  const [animeList, setAnimeList] = useState<AnimeBrief[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const genreFilter = searchParams.get('genre') || '';
  const sortFilter = searchParams.get('sort') || '';
  const seasonFilter = searchParams.get('season') || '';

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

  const totalPages = pagination?.total_pages || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-text-primary">
            Anime Catalog
          </h1>
          <p className="text-text-secondary mt-1">
            {pagination?.total?.toLocaleString() || '0'} anime available
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <select
            className="input w-auto min-w-[120px]"
            defaultValue={sortFilter}
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) {
                params.set('sort', e.target.value);
              } else {
                params.delete('sort');
              }
              window.location.href = `/catalog?${params.toString()}`;
            }}
          >
            <option value="">Sort By</option>
            <option value="trending">Trending</option>
            <option value="popular">Popular</option>
            <option value="recent">Recently Updated</option>
            <option value="score">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Active Filters */}
      {genreFilter && (
        <div className="flex items-center gap-3 mb-6">
          <span className="text-sm text-text-secondary">Filter:</span>
          <span className="px-3 py-1 text-sm rounded-full bg-accent/20 text-accent">
            {genreFilter}
          </span>
          <button
            onClick={() => {
              const params = new URLSearchParams(searchParams);
              params.delete('genre');
              window.location.href = `/catalog?${params.toString()}`;
            }}
            className="text-sm text-accent hover:underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Anime Grid */}
      {isLoading ? (
        <LoadingGrid />
      ) : animeList.length === 0 ? (
        <div className="text-center py-16">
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
          <h3 className="text-xl font-display font-semibold text-text-primary mb-2">
            No anime found
          </h3>
          <p className="text-text-secondary max-w-md mx-auto">
            Try adjusting your filters or search for something specific.
          </p>
          <button
            onClick={() => window.location.href = '/catalog'}
            className="btn btn-primary mt-6"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <AnimeCardGrid className="stagger-children">
            {animeList.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </AnimeCardGrid>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12 mb-8">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    // Show first, last, current, and nearby pages
                    if (page === 1 || page === totalPages || Math.abs(page - currentPage) <= 2) {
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
                          onClick={() => setCurrentPage(page)}
                          className="px-3 py-1 text-sm font-medium rounded-full hover:bg-glass-bg-hover transition-colors"
                        >
                          {page}
                        </button>
                      )}
                    </span>
                  ))
                }
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
