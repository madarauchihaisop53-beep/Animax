"use client";

/**
 * Search over the full TMDb catalog (instant, server-proxied), filtered to
 * anime (Animation genre). Type/genre/year/sort filters narrow the results.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MediaGrid } from "@/components/content/MediaGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useDebouncedValue } from "@/hooks/useDebounced";
import { apiGet } from "@/lib/client-api";
import { GENRES } from "@/lib/genres";
import type { TmdbListResult, TmdbPaged } from "@/lib/tmdb";
import { toCardItems, mediaTypeOf, isAnimeResult } from "@/lib/search-utils";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), 350);
  const [type, setType] = useState("");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("relevance");

  const [results, setResults] = useState<TmdbListResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Shareable ?q= state.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    if (q) {
      setQuery(q);
      inputRef.current?.select();
    } else {
      inputRef.current?.focus();
    }
  }, []);
  const urlSynced = useRef(false);
  useEffect(() => {
    if (!urlSynced.current) {
      urlSynced.current = true;
      return;
    }
    const url = new URL(window.location.href);
    if (debouncedQuery) url.searchParams.set("q", debouncedQuery);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url.toString());
  }, [debouncedQuery]);

  // Live search against TMDb (cancels stale in-flight requests).
  useEffect(() => {
    const id = ++reqId.current;
    if (!debouncedQuery) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const data = await apiGet<TmdbPaged<TmdbListResult>>(
          "search/multi",
          {
            query: debouncedQuery,
            page: 1,
          },
          controller.signal,
        );
        if (id !== reqId.current || controller.signal.aborted) return;
        setResults(data.results.filter(isAnimeResult).filter((r) => mediaTypeOf(r) !== null));
      } catch (e) {
        if (id === reqId.current && !controller.signal.aborted) {
          setResults([]);
          setError((e as Error).message || "Search failed.");
        }
      } finally {
        if (id === reqId.current && !controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [debouncedQuery]);

  const filtered = useMemo(() => {
    let rows = results;
    if (type) rows = rows.filter((r) => mediaTypeOf(r) === type);
    if (genre) rows = rows.filter((r) => (r.genre_ids ?? []).includes(Number(genre)));
    if (year) rows = rows.filter((r) => (r.release_date || r.first_air_date || "").startsWith(year));
    const cards = toCardItems(rows);
    if (sort === "score") cards.sort((a, b) => b.voteAverage - a.voteAverage);
    else if (sort === "year") cards.sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0));
    else if (sort === "title") cards.sort((a, b) => a.title.localeCompare(b.title));
    return cards;
  }, [results, type, genre, year, sort]);

  const years = useMemo(() => {
    const set = new Set(
      results.map((r) => (r.release_date || r.first_air_date || "").slice(0, 4)).filter(Boolean),
    );
    return [...set].sort().reverse();
  }, [results]);

  const idJump = /^\d+$/.test(debouncedQuery) ? debouncedQuery : null;

  return (
    <div className="pb-14">
      <PageHeader
        title="Search"
        subtitle="Searches the full anime catalog — every show, every season, and anime movies."
      />
      <div className="mx-auto mt-8 w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={inputRef}
            type="search"
            aria-label="Search anime titles or TMDB ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, or type a TMDB series ID…"
            className="glass-strong min-w-[260px] flex-1 rounded-xl px-4 py-3 text-base text-white outline-none ring-1 ring-white/12 placeholder:text-muted focus:ring-accent/60"
          />
          <Select
            ariaLabel="Filter by type"
            value={type}
            onChange={setType}
            options={[
              { value: "", label: "All types" },
              { value: "tv", label: "Series" },
              { value: "movie", label: "Movies" },
            ]}
          />
          <Select
            ariaLabel="Filter by genre"
            value={genre}
            onChange={setGenre}
            options={[{ value: "", label: "Any genre" }, ...GENRES.map((g) => ({ value: String(g.id), label: g.name }))]}
          />
          <Select
            ariaLabel="Filter by year"
            value={year}
            onChange={setYear}
            options={[{ value: "", label: "Any year" }, ...years.map((y) => ({ value: y, label: y }))]}
          />
          <Select
            ariaLabel="Sort results"
            value={sort}
            onChange={setSort}
            options={[
              { value: "relevance", label: "Best match" },
              { value: "score", label: "Top rated" },
              { value: "year", label: "Newest" },
              { value: "title", label: "A–Z" },
            ]}
          />
        </div>

        {idJump && (
          <p className="mt-4 text-sm text-muted">
            Open directly:{" "}
            <Link href={`/series/${idJump}`} className="text-accent underline">
              series #{idJump}
            </Link>{" "}
            ·{" "}
            <Link href={`/movie/${idJump}`} className="text-accent underline">
              movie #{idJump}
            </Link>
          </p>
        )}

        <div className="mt-8">
          {loading && <Spinner label="Searching the catalog" />}
          {error && <p className="py-10 text-center text-sm text-danger">{error}</p>}
          {!loading && !error && debouncedQuery && filtered.length === 0 && (
            <div className="glass rounded-2xl p-10 text-center text-muted">
              No anime matches for “{debouncedQuery}”. Try a different spelling or clear the filters.
            </div>
          )}
          {!debouncedQuery && !loading && (
            <div className="glass rounded-2xl p-10 text-center text-muted">
              Start typing to search — e.g. “Black Clover”, “Frieren”, or “Doraemon”.
            </div>
          )}
          {filtered.length > 0 && <MediaGrid items={filtered} />}
        </div>
      </div>
    </div>
  );
}
