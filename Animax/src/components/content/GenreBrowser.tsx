"use client";

import { Reveal } from "@/components/anim";

/**
 * Genre browser — pick a genre, see anime series + movies in it
 * (always combined with the Animation + Japanese-language anime filter).
 */

import { useState } from "react";
import { MediaGrid } from "./MediaGrid";
import { Spinner } from "@/components/ui/Spinner";
import { apiGet } from "@/lib/client-api";
import { GENRES } from "@/lib/genres";
import type { TmdbListResult, TmdbPaged } from "@/lib/tmdb";

const EMPTY_PAGE: TmdbPaged<TmdbListResult> = { page: 1, results: [], total_pages: 0, total_results: 0 };
import { toCardItems, type CardItem } from "@/lib/map";

export function GenreBrowser() {
  const [genre, setGenre] = useState<number | null>(null);
  const [items, setItems] = useState<CardItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  async function pick(id: number) {
    setGenre(id);
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const [tv, movie] = await Promise.all([
        apiGet<TmdbPaged<TmdbListResult>>("discover/tv", {
          with_genres: `16,${id}`,
          with_original_language: "ja",
          sort_by: "popularity.desc",
          page: 1,
        }).catch(() => EMPTY_PAGE),
        apiGet<TmdbPaged<TmdbListResult>>("discover/movie", {
          with_genres: `16,${id}`,
          with_original_language: "ja",
          sort_by: "popularity.desc",
          page: 1,
        }).catch(() => EMPTY_PAGE),
      ]);
      const merged = [...toCardItems(tv.results), ...toCardItems(movie.results)];
      const seen = new Set<string>();
      setItems(merged.filter((c) => {
        const k = `${c.mediaType}:${c.id}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }));
    } catch (e) {
      setError((e as Error).message || "Could not load this genre.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8">
      <Reveal as="div" className="flex flex-wrap gap-2" staggerMs={18} y={14}>
        {GENRES.filter((g) => g.id !== 16).map((g) => (
          <button
            key={g.id}
            data-tv-focus
            onClick={() => pick(g.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              genre === g.id
                ? "bg-accent text-white"
                : "glass text-white/90 hover:bg-white/14"
            }`}
          >
            {g.name}
          </button>
        ))}
      </Reveal>

      <div className="mt-8">
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-muted">
            <Spinner label="Loading genre" /> Loading…
          </div>
        )}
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
        {items.length > 0 && <MediaGrid items={items} />}
      </div>
    </div>
  );
}
