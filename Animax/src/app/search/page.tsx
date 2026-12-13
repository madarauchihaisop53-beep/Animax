"use client";

/**
 * Search over the full TMDb catalog (instant, server-proxied), filtered to
 * anime (Animation genre). Type/genre/year/sort filters narrow the results.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MediaGrid } from "@/components/content/MediaGrid";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { apiGet } from "@/lib/client-api";
import { GENRES } from "@/lib/genres";
import type { TmdbListResult, TmdbPaged, MediaType } from "@/lib/tmdb";
import { toCardItems, mediaTypeOf, isAnimeResult } from "@/lib/search-utils";

function useDebouncedValue(value: string, delay = 300): string {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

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
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url.toString());
  }, [query]);

  // Live search against TMDb.
  useEffect(() => {
    const id = ++reqId.current;
    if (!debouncedQuery) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const data = await apiGet<TmdbPaged<TmdbListResult>>("search/multi", {
          query: debouncedQuery,
          page: 1,
        });
        if (id !== reqId.current) return;
        setResults(data.results.filter(isAnimeResult).filter((r) => mediaTypeOf(r) !== null));
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message || "Search failed.");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    })();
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
    <div className="mx-auto w-full max-w-[1800px] px-4 pb-14 sm:px-6 lg:px-10">
      <div className="mb-6 max-w-3xl">
        <h1 className="text-display text-4xl text-white sm:text-5xl">Search</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Searches the full anime catalog — every show, every season, and anime movies.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles, or type a TMDB series ID…"
          className="glass-strong min-w-[260px] flex-1 rounded-xl px-4 py-3 text-base text-white outline-none ring-1 ring-white/12 placeholder:text-zinc-500 focus:ring-accent/60"
        />
        <Select
          value={type}
          onChange={setType}
          options={[
            { value: "", label: "All types" },
            { value: "tv", label: "Series" },
            { value: "movie", label: "Movies" },
          ]}
        />
        <Select
          value={genre}
          onChange={setGenre}
          options={[{ value: "", label: "Any genre" }, ...GENRES.map((g) => ({ value: String(g.id), label: g.name }))]}
        />
        <Select
          value={year}
          onChange={setYear}
          options={[{ value: "", label: "Any year" }, ...years.map((y) => ({ value: y, label: y }))]}
        />
        <Select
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
        <p className="mt-4 text-sm text-zinc-300">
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
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-zinc-400">
            <Spinner label="Searching" /> Searching the catalog…
          </div>
        )}
        {error && <p className="py-10 text-center text-sm text-red-300">{error}</p>}
        {!loading && !error && debouncedQuery && filtered.length === 0 && (
          <div className="glass rounded-2xl p-10 text-center text-zinc-300">
            No anime matches for “{debouncedQuery}”. Try a different spelling or clear the filters.
          </div>
        )}
        {!debouncedQuery && !loading && (
          <div className="glass rounded-2xl p-10 text-center text-zinc-400">
            Start typing to search — e.g. “Black Clover”, “Frieren”, or “Doraemon”.
          </div>
        )}
        {filtered.length > 0 && <MediaGrid items={filtered} />}
      </div>
    </div>
  );
}
