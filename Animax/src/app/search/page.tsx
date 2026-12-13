"use client";

/**
 * Search page — honest client-side search. Anikoto documents no search
 * endpoint, so queries filter the recent catalogue pooled in the browser
 * (title / alternative / native / all listed titles). "Search wider" pulls
 * more catalog pages into the pool. A numeric query offers a direct
 * series-ID jump.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { apiGet } from "@/lib/client-api";
import type { AnikotoListResult, AnikotoRow } from "@/lib/anikoto";
import { parseSeason } from "@/lib/seasons";
import { toCardItems, scoreOf, titleOf } from "@/lib/map";
import { SORT_OPTIONS, collectGenres, rowGenres, type SortValue } from "@/lib/genres";
import { useDebouncedValue } from "@/hooks/useDebounced";
import { MediaGrid } from "@/components/content/MediaGrid";
import { Button } from "@/components/ui/Button";
import { Spinner, CardSkeleton } from "@/components/ui/Spinner";
import { Select } from "@/components/ui/Select";
import Link from "next/link";

const PER_PAGE = 24;
const INITIAL_PAGES = 3;
/** Auto-deepen the pool this far when a query has almost no hits. */
const AUTO_MAX_PAGES = 20;

/** Lower = stronger match. Used to float exact franchise/title hits to the top. */
function relevanceTier(r: AnikotoRow, q: string): number {
  const needle = q.toLowerCase();
  const title = (r.title ?? "").toLowerCase();
  const base = parseSeason(r.title, r.alternative).baseKey;
  if (title.startsWith(needle) || base.startsWith(needle)) return 0;
  if (title.includes(needle) || base.includes(needle)) return 1;
  return 2;
}

function matches(r: AnikotoRow, q: string): boolean {
  const needle = q.toLowerCase();
  return [r.title, r.alternative, r.native, r.titles]
    .filter((s): s is string => !!s)
    .some((s) => s.toLowerCase().includes(needle));
}

function applySort(rows: AnikotoRow[], sort: SortValue): AnikotoRow[] {
  const sorted = [...rows];
  switch (sort) {
    case "score":
      sorted.sort((a, b) => scoreOf(b) - scoreOf(a));
      break;
    case "year":
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
      break;
    case "title":
      sorted.sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
      break;
    default:
      sorted.sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
  }
  return sorted;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState<SortValue>("updated");

  const [pool, setPool] = useState<AnikotoRow[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(0);
  const [maxPages, setMaxPages] = useState(INITIAL_PAGES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    if (q) {
      setQuery(q);
      inputRef.current?.select();
    } else {
      inputRef.current?.focus();
    }
  }, []);

  // Keep the query shareable via ?q= (silent URL update, no navigation).
  const urlSynced = useRef(false);
  useEffect(() => {
    if (!urlSynced.current) {
      urlSynced.current = true;
      return;
    }
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url.toString());
  }, [query]);

  // Pool initial catalog pages (and more on demand).
  useEffect(() => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const fetched: AnikotoRow[] = [];
        for (let p = 1; p <= INITIAL_PAGES; p++) {
          const data = await apiGet<AnikotoListResult>("recent-anime", {
            page: p,
            per_page: PER_PAGE,
          });
          fetched.push(...data.data);
          if (id !== reqId.current) return;
          setMaxPages(data.pagination?.total_pages ?? INITIAL_PAGES);
        }
        if (id !== reqId.current) return;
        setPool(fetched);
        setPagesLoaded(INITIAL_PAGES);
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message || "Could not load the catalog.");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    })();
  }, []);

  const widen = async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const data = await apiGet<AnikotoListResult>("recent-anime", {
        page: pagesLoaded + 1,
        per_page: PER_PAGE,
      });
      if (id !== reqId.current) return;
      setPool((prev) => [...prev, ...data.data]);
      setPagesLoaded((n) => n + 1);
      setMaxPages(data.pagination?.total_pages ?? maxPages);
    } catch (e) {
      if (id === reqId.current) setError((e as Error).message || "Could not load more.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  const genreOptions = useMemo(() => {
    return [{ value: "", label: "Any genre" }, ...collectGenres(pool).map((g) => ({ value: g.name, label: g.name }))];
  }, [pool]);

  const yearOptions = useMemo(() => {
    const years = [...new Set(pool.map((r) => r.year).filter((y): y is number => !!y))].sort((a, b) => b - a);
    return [{ value: "", label: "Any year" }, ...years.map((y) => ({ value: String(y), label: String(y) }))];
  }, [pool]);

  const results = useMemo(() => {
    let rows = pool;
    if (debouncedQuery) rows = rows.filter((r) => matches(r, debouncedQuery));
    if (genre) rows = rows.filter((r) => rowGenres(r.terms_by_type).includes(genre));
    if (year) rows = rows.filter((r) => String(r.year ?? "") === year);
    const sorted = applySort(rows, sort);
    if (debouncedQuery) {
      sorted.sort((a, b) => relevanceTier(a, debouncedQuery) - relevanceTier(b, debouncedQuery));
    }
    return sorted;
  }, [pool, debouncedQuery, genre, year, sort]);

  // Deep search: the catalog API has no search endpoint, so when a query has
  // almost no hits in the pooled pages, keep pulling pages automatically
  // (bounded) instead of making the user click blindly.
  useEffect(() => {
    if (!debouncedQuery || loading) return;
    if (pagesLoaded >= Math.min(maxPages, AUTO_MAX_PAGES)) return;
    const hits = pool.filter((r) => matches(r, debouncedQuery)).length;
    if (hits < 3) void widen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, pool, loading, pagesLoaded, maxPages]);

  const idJump = /^\d+$/.test(debouncedQuery) ? debouncedQuery : null;

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 pb-14 sm:px-6 lg:px-10">
      <div className="mb-6 max-w-3xl">
        <h1 className="text-display text-4xl text-white sm:text-5xl">Search</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Search runs over the recent catalog pooled in your browser — click &quot;Search wider&quot;
          to pull more catalog pages in.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles… or type a series ID"
          data-tv-focus
          className="glass h-12 flex-1 rounded-xl px-4 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-accent/60"
        />
        <div className="flex flex-wrap gap-2">
          <Select label="" value={genre} onChange={setGenre} options={genreOptions} />
          <Select label="" value={year} onChange={setYear} options={yearOptions} />
          <Select
            label=""
            value={sort}
            onChange={(v) => setSort(v as SortValue)}
            options={SORT_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
          />
          <Button variant="secondary" onClick={widen} disabled={loading || pagesLoaded >= maxPages}>
            Search wider ({pagesLoaded * PER_PAGE})
          </Button>
        </div>
      </div>

      {idJump && (
        <div className="mb-6">
          <Link
            href={`/series/${idJump}`}
            data-tv-focus
            className="glass inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold text-accent hover:bg-white/10"
          >
            Open series #{idJump} →
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-6 text-center">
          <p className="mb-3 text-red-300">{error}</p>
          <Button onClick={widen} variant="secondary">Retry</Button>
        </div>
      )}

      {loading && pool.length === 0 ? (
        <div>
          <Spinner label="Loading catalog" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : (
        <MediaGrid
          items={toCardItems(results)}
          emptyMessage={
            debouncedQuery
              ? `No matches in the pooled catalog for “${debouncedQuery}”. Try Search wider.`
              : "No titles match the filters."
          }
        />
      )}
    </div>
  );
}
