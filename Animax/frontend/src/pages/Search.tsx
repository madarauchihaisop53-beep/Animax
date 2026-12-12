import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimeCard, AnimeCardGrid } from '../components/anime/AnimeCard';
import type { AnimeBrief } from '../types';
import api from '../services/api';

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<AnimeBrief[]>([]);
  const [anilistResults, setAnilistResults] = useState<unknown[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const performSearch = useCallback((searchQuery: string) => {
    if (searchQuery.length < 2) {
      setResults([]);
      setAnilistResults([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    api.searchAnime(searchQuery).then((response) => {
      setResults((response.data || []) as AnimeBrief[]);
      setAnilistResults(response.anilist || []);
    }).catch((error) => {
      console.error('Search error:', error);
      setResults([]);
      setAnilistResults([]);
    }).finally(() => {
      setIsLoading(false);
    });
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, performSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.length >= 2) {
      setSearchParams({ q: query });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-display font-bold text-text-primary mb-2">
          Search Anime
        </h1>
        <p className="text-text-secondary">
          Find your favorite anime titles
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="mb-8">
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="input pl-12"
            placeholder="Search for anime..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </form>

      {/* Results */}
      {isLoading && hasSearched ? (
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-text-secondary">Searching...</p>
        </div>
      ) : query.length >= 2 && !isLoading ? (
        <>
          {/* Results Count */}
          <div className="mb-6 flex items-center justify-between">
            <p className="text-text-secondary">
              {results.length + anilistResults.length} results for &ldquo;{query}&rdquo;
            </p>
          </div>

          {/* Internal Results */}
          {results.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-display font-semibold text-text-primary mb-4">
                From Animax Catalog
              </h2>
              <AnimeCardGrid className="stagger-children">
                {results.map((anime) => (
                  <AnimeCard key={anime.id} anime={anime} />
                ))}
              </AnimeCardGrid>
            </div>
          )}

          {/* AniList Results (if different) */}
          {anilistResults.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-display font-semibold text-text-primary mb-4">
                From AniList
              </h2>
              <AnimeCardGrid className="stagger-children">
                {anilistResults.slice(0, 12).map((anime, index) => (
                  <div key={index} className="anime-card cursor-pointer">
                    <div className="anime-card-image">
                      <img
                        src={(anime as { coverImage?: { large?: string } }).coverImage?.large || 'https://via.placeholder.com/300x450?text=No+Image'}
                        alt={(anime as { title?: { romaji?: string } }).title?.romaji || ''}
                      />
                      <div className="anime-card-overlay">
                        <button className="btn btn-primary">View Details</button>
                      </div>
                    </div>
                    <div className="anime-card-info">
                      <h3 className="anime-card-title">
                        {(anime as { title?: { romaji?: string; english?: string } }).title?.romaji || (anime as { title?: { english?: string } }).title?.english || 'Unknown Title'}
                      </h3>
                      <div className="anime-card-meta">
                        {(anime as { averageScore?: number }).averageScore && (
                          <span className="anime-card-score">{(anime as { averageScore?: number }).averageScore}</span>
                        )}
                        {(anime as { episodes?: number }).episodes && <span>{(anime as { episodes?: number }).episodes} eps</span>}
                        {(anime as { status?: string }).status && <span>{(anime as { status?: string }).status}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </AnimeCardGrid>
            </div>
          )}

          {/* No Results */}
          {results.length === 0 && anilistResults.length === 0 && (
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
                No results found
              </h3>
              <p className="text-text-secondary max-w-md mx-auto">
                We couldn&apos;t find any anime matching &ldquo;{query}&rdquo;.
                Try different keywords or check the spelling.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16">
          <svg
            viewBox="0 0 24 24"
            className="w-16 h-16 mx-auto mb-4 text-text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <h3 className="text-xl font-display font-semibold text-text-primary mb-2">
            Search for anime
          </h3>
          <p className="text-text-secondary max-w-md mx-auto">
            Enter a title to search across our catalog and AniList.
          </p>
        </div>
      )}
    </div>
  );
}
