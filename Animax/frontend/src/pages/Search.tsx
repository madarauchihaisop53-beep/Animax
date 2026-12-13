import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { AnimeCard, type AnimeCardData } from '../components/anime/AnimeCard';
import { Spinner, EmptyState, ErrorState } from '../components/ui/feedback';

interface SearchResponse {
  data: AnimeCardData[];
  anilist?: unknown[];
}

export function Search() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<AnimeCardData[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Deep-links (?q=) run a search immediately.
  useEffect(() => {
    const initial = searchParams.get('q');
    if (initial && initial.trim().length >= 2) {
      runSearch(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const runSearch = (q: string) => {
    const term = q.trim();
    if (term.length < 2) {
      setResults(null);
      setFailed(false);
      return;
    }
    setIsSearching(true);
    setFailed(false);
    api
      .searchAnime(term)
      .then((res) => {
        const payload = res as unknown as SearchResponse;
        setResults(payload.data || []);
      })
      .catch(() => {
        setFailed(true);
        setResults([]);
      })
      .finally(() => setIsSearching(false));
  };

  const onChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(value), 350);
  };

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <header className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary tracking-tight">Search</h1>
        <p className="mt-2 text-text-secondary">Find any series by title — romaji, English, or native.</p>

        <div className="mt-6 relative">
          <svg
            viewBox="0 0 24 24"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Search anime…"
            className="input !pl-12 !py-4 text-base"
            aria-label="Search anime"
          />
        </div>
      </header>

      {isSearching && <Spinner label="Searching…" />}

      {!isSearching && failed && (
        <ErrorState description="Search is unavailable right now." onRetry={() => runSearch(query)} />
      )}

      {!isSearching && !failed && results === null && (
        <EmptyState
          title="Start typing to search"
          description="Results appear as you type — at least two characters."
        />
      )}

      {!isSearching && !failed && results !== null && results.length === 0 && query.trim().length >= 2 && (
        <EmptyState
          title={`No results for “${query.trim()}”`}
          description="Try a different spelling, or browse the catalog instead."
        />
      )}

      {!isSearching && !failed && results !== null && results.length > 0 && (
        <>
          <p className="text-sm text-text-secondary mb-6">
            {results.length} result{results.length === 1 ? '' : 's'} for “{query.trim()}”
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
            {results.map((a, i) => (
              <AnimeCard key={`${a.slug || a.id || i}-${i}`} anime={a} wide />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
