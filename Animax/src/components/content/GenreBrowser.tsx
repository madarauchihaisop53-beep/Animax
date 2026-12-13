"use client";

/**
 * Genre browser — Anikoto exposes no genre-filter endpoint, so genre views are
 * honestly built client-side: pages of the recent catalogue are pooled as you
 * browse and filtered by the selected genre. The chip row shows live counts.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiGet } from "@/lib/client-api";
import type { AnikotoListResult, AnikotoRow } from "@/lib/anikoto";
import { toCardItems } from "@/lib/map";
import { collectGenres, rowGenres } from "@/lib/genres";
import { MediaGrid } from "./MediaGrid";
import { Button } from "@/components/ui/Button";
import { Spinner, CardSkeleton } from "@/components/ui/Spinner";

const PER_PAGE = 24;

export function GenreBrowser() {
  const [genre, setGenre] = useState<string | null>(null);
  const [pool, setPool] = useState<AnikotoRow[]>([]);
  const [page, setPage] = useState(1);
  const [maxPages, setMaxPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  // Deep-link support: /genres?genre=Action preselects the chip.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const g = params.get("genre");
      if (g) setGenre(g);
    } catch {
      /* keep defaults */
    }
  }, []);

  const load = useCallback(
    async (reset: boolean) => {
      const id = ++reqId.current;
      const nextPage = reset ? 1 : page + 1;
      setLoading(true);
      setError(null);
      try {
        const data = await apiGet<AnikotoListResult>("recent-anime", {
          page: nextPage,
          per_page: PER_PAGE,
        });
        if (id !== reqId.current) return;
        setPool((prev) => (reset ? data.data : [...prev, ...data.data]));
        setPage(nextPage);
        setMaxPages(data.pagination?.total_pages ?? nextPage);
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message || "Could not load titles.");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [page],
  );

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chips = useMemo(() => collectGenres(pool), [pool]);
  const filtered = useMemo(
    () => (genre ? pool.filter((r) => rowGenres(r.terms_by_type).includes(genre)) : pool),
    [pool, genre],
  );

  return (
    <div>
      {/* Genre chips */}
      <div className="mb-3 flex flex-wrap gap-2">
        <button
          data-tv-focus
          onClick={() => setGenre(null)}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
            genre === null
              ? "border-accent bg-accent text-accent-ink"
              : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/10"
          }`}
        >
          All
        </button>
        {chips.map((g) => (
          <button
            key={g.name}
            data-tv-focus
            onClick={() => setGenre(g.name)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              genre === g.name
                ? "border-accent bg-accent text-accent-ink"
                : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/10"
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>
      <p className="mb-6 text-xs text-zinc-500">
        Filtered from the recent catalog as you browse — load more to widen the selection.
      </p>

      {error && (
        <div className="mb-6 text-center">
          <p className="mb-3 text-red-300">{error}</p>
          <Button onClick={() => load(true)} variant="secondary">Retry</Button>
        </div>
      )}

      <MediaGrid items={toCardItems(filtered)} emptyMessage="No titles in this genre yet — try Load more." />

      {loading && (
        <div className="mt-6">
          <Spinner label="Loading" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </div>
      )}

      {!loading && page < maxPages && pool.length > 0 && (
        <div className="mt-10 flex justify-center">
          <Button onClick={() => load(false)} size="lg" variant="secondary" className="min-w-[220px]">
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
