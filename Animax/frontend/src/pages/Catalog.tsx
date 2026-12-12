import { useEffect, useState } from 'react';
import api from '../services/api';
import { AnimeCard, type AnimeCardData } from '../components/anime/AnimeCard';
import { PosterSkeleton, ErrorState, EmptyState } from '../components/ui/feedback';
import type { Pagination } from '../types';

export function Catalog() {
  const [items, setItems] = useState<AnimeCardData[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = (targetPage: number) => {
    setIsLoading(true);
    setFailed(false);
    api
      .getRecentAnime(targetPage, 24)
      .then((res) => {
        setItems((res.data || []) as AnimeCardData[]);
        setPagination((res.pagination as Pagination) || null);
      })
      .catch(() => setFailed(true))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = pagination?.total_pages || 1;

  return (
    <div className="fade-in max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary tracking-tight">Catalog</h1>
        <p className="mt-2 text-text-secondary">
          The full Animax catalogue — fresh episodes and titles, updated continuously.
        </p>
      </header>

      {failed ? (
        <ErrorState onRetry={() => load(page)} description="The catalogue service didn't respond." />
      ) : isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="w-full">
              <PosterSkeleton />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="No titles yet" description="The catalogue is warming up — check back soon." />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
            {items.map((a, i) => (
              <AnimeCard key={`${a.slug || a.id || i}-${i}`} anime={a} wide />
            ))}
          </div>

          <div className="mt-12 flex items-center justify-center gap-3">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← Previous
            </button>
            <span className="text-sm text-text-secondary px-2 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
