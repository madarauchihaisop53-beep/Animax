"use client";

import { Reveal } from "@/components/anim";

/**
 * Genre browser — pick a genre, see anime series + movies in it
 * (always combined with the Animation + Japanese-language anime filter).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { MediaGrid } from "./MediaGrid";
import { Spinner } from "@/components/ui/Spinner";
import { apiGet } from "@/lib/client-api";
import { GENRES } from "@/lib/genres";
import type { TmdbListResult, TmdbPaged } from "@/lib/tmdb";
import { toCardItems, type CardItem } from "@/lib/map";

const EMPTY_PAGE: TmdbPaged<TmdbListResult> = { page: 1, results: [], total_pages: 0, total_results: 0 };
const BROWSE_GENRES = GENRES.filter((g) => g.id !== 16);

export function GenreBrowser() {
  const [genre, setGenre] = useState<number | null>(null);
  const [items, setItems] = useState<CardItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const reqIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const pick = useCallback(async (id: number, syncUrl = true) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    setGenre(id);
    setLoading(true);
    setError(null);
    setSearched(true);

    if (syncUrl && typeof window !== "undefined") {
      const match = BROWSE_GENRES.find((g) => g.id === id);
      if (match) {
        const url = new URL(window.location.href);
        url.searchParams.set("genre", match.name);
        window.history.replaceState(null, "", url.toString());
      }
    }

    try {
      const [tv, movie] = await Promise.all([
        apiGet<TmdbPaged<TmdbListResult>>(
          "discover/tv",
          {
            with_genres: `16,${id}`,
            with_original_language: "ja",
            sort_by: "popularity.desc",
            page: 1,
          },
          controller.signal,
        ).catch(() => EMPTY_PAGE),
        apiGet<TmdbPaged<TmdbListResult>>(
          "discover/movie",
          {
            with_genres: `16,${id}`,
            with_original_language: "ja",
            sort_by: "popularity.desc",
            page: 1,
          },
          controller.signal,
        ).catch(() => EMPTY_PAGE),
      ]);
      if (reqId !== reqIdRef.current || controller.signal.aborted) return;
      const merged = [...toCardItems(tv.results), ...toCardItems(movie.results)];
      const seen = new Set<string>();
      setItems(merged.filter((c) => {
        const k = `${c.mediaType}:${c.id}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }));
    } catch (e) {
      if (reqId === reqIdRef.current && !controller.signal.aborted) {
        setItems([]);
        setError((e as Error).message || "Could not load this genre.");
      }
    } finally {
      if (reqId === reqIdRef.current && !controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("genre")?.trim().toLowerCase();
    if (!param) return;
    const match = BROWSE_GENRES.find(
      (g) => g.name.toLowerCase() === param || String(g.id) === param,
    );
    if (match) pick(match.id, false);
    return () => abortRef.current?.abort();
  }, [pick]);

  return (
    <div className="mt-8">
      <Reveal as="div" className="flex flex-wrap gap-2" staggerMs={18} y={14}>
        {BROWSE_GENRES.map((g) => (
          <button
            key={g.id}
            data-tv-focus
            aria-pressed={genre === g.id}
            onClick={() => pick(g.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              genre === g.id
                ? "bg-accent text-[#1a1206]"
                : "glass text-white/90 hover:bg-white/14"
            }`}
          >
            {g.name}
          </button>
        ))}
      </Reveal>

      <div className="mt-8">
        {loading && <Spinner label="Loading genre" />}
        {error && <p className="py-10 text-center text-sm text-danger">{error}</p>}
        {!loading && searched && items.length === 0 && !error && (
          <div className="glass rounded-2xl p-10 text-center text-muted">
            Nothing found in this genre yet.
          </div>
        )}
        {!searched && !loading && (
          <div className="glass rounded-2xl p-10 text-center text-muted">
            Pick a genre above to explore.
          </div>
        )}
        {items.length > 0 && !loading && <MediaGrid items={items} />}
      </div>
    </div>
  );
}
