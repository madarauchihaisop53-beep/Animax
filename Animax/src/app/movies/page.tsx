"use client";

/**
 * Anime movies — Anikoto rows whose terms_by_type.type includes "Movie".
 * The catalog API has no type filter, so this pools recent-anime pages and
 * filters client-side, with an explicit "find more" deepening control.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { MediaGrid } from "@/components/content/MediaGrid";
import { CardSkeleton, Spinner } from "@/components/ui/Spinner";
import { apiGet } from "@/lib/client-api";
import type { AnikotoListResult, AnikotoRow } from "@/lib/anikoto";
import { toCardItems, type CardItem } from "@/lib/map";

const PAGE_SIZE = 24;

/** Fetch catalog pages in small parallel batches (rate-limit friendly). */
async function fetchPages(
  fromPage: number,
  toPage: number,
  onPage: (page: number, rows: AnikotoRow[], totalPages?: number) => void,
): Promise<void> {
  const CONCURRENCY = 6;
  for (let start = fromPage; start <= toPage; start += CONCURRENCY) {
    const batch: number[] = [];
    for (let p = start; p <= Math.min(start + CONCURRENCY - 1, toPage); p++) batch.push(p);
    const results = await Promise.all(
      batch.map((p) =>
        apiGet<AnikotoListResult>("recent-anime", { page: p, per_page: PAGE_SIZE }),
      ),
    );
    results.forEach((data, i) => onPage(batch[i], data.data, data.pagination?.total_pages));
  }
}

const INITIAL_PAGES = 12;
const STEP = 6;
const MAX_PAGES = 48;

function isMovie(row: AnikotoRow): boolean {
  return (row.terms_by_type?.type ?? []).includes("Movie");
}

export default function MoviesPage() {
  const [items, setItems] = useState<CardItem[]>([]);
  const [rawCount, setRawCount] = useState(0);
  const [pagesLoaded, setPagesLoaded] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);
  const seen = useRef(new Set<number>());

  const load = useCallback(async (fromPage: number, toPage: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const found: AnikotoRow[] = [];
      const runSeen = new Set<number>();
      await fetchPages(fromPage, toPage, (p, rows) => {
        if (id !== reqId.current) return;
        for (const row of rows) {
          if (seen.current.has(row.id) || runSeen.has(row.id)) continue;
          runSeen.add(row.id);
          if (isMovie(row)) found.push(row);
        }
        setPagesLoaded(p);
        setRawCount((c) => c + rows.length);
      });
      if (id !== reqId.current) return;
      for (const rid of runSeen) seen.current.add(rid);
      if (found.length > 0) setItems((prev) => [...prev, ...toCardItems(found)]);
    } catch (err) {
      if (id === reqId.current) setError((err as Error).message || "Could not load the catalog.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  // initial pool
  useEffect(() => {
    void load(1, INITIAL_PAGES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canDeepen = pagesLoaded < MAX_PAGES;

  return (
    <div className="pb-16">
      <PageHeader
        title="Anime Movies"
        subtitle="Feature films and movie entries from the anime catalog — series and specials stay under Series."
      />

      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">

      {error && (
        <p className="mt-8 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="mt-8 text-zinc-400">
          No movies found in the scanned catalog pages yet — try finding more below.
        </p>
      )}

      {items.length > 0 && (
        <div className="mt-8">
          <MediaGrid items={items} />
        </div>
      )}

      {loading && (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        {canDeepen && !loading && (
          <button
            data-tv-focus
            onClick={() => void load(pagesLoaded + 1, pagesLoaded + STEP)}
            className="glass-strong rounded-full px-6 py-3 font-semibold text-white transition-colors hover:bg-white/18"
          >
            Find more movies
          </button>
        )}
        {loading && (
          <span className="flex items-center gap-2 text-sm text-zinc-400">
            <Spinner /> Scanning catalog…
          </span>
        )}
        {!loading && (
          <p className="w-full text-center text-xs text-zinc-500">
            {items.length} movie{items.length === 1 ? "" : "s"} found in {pagesLoaded * PAGE_SIZE} scanned
            titles{canDeepen ? " — the catalog has ~9,900, keep looking for more." : "."}
          </p>
        )}
      </div>
      </div>
    </div>
  );
}
