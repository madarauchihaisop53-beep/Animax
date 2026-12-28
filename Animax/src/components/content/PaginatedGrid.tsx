"use client";

/**
 * Server-seeded, client-paginated poster grid over TMDb discover
 * (anime-only: Animation genre + Japanese original language).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { MediaGrid } from "./MediaGrid";
import { Button } from "@/components/ui/Button";
import { CardSkeleton } from "@/components/ui/Spinner";
import { apiGet } from "@/lib/client-api";
import type { TmdbPaged, TmdbListResult, MediaType } from "@/lib/tmdb";
import { toCardItems, type CardItem } from "@/lib/map";

const ANIME = { with_genres: "16", with_original_language: "ja" };

function combineGenres(extra?: string): string {
  if (!extra) return ANIME.with_genres;
  const set = new Set(["16"]);
  for (const part of extra.split(",")) {
    const trimmed = part.trim();
    if (/^\d+$/.test(trimmed)) set.add(trimmed);
  }
  return [...set].join(",");
}

export function PaginatedGrid({
  media,
  sortBy = "popularity.desc",
  genres,
  year,
  initialItems,
  initialPage = 1,
  totalPages,
  emptyMessage,
}: {
  media: MediaType;
  sortBy?: string;
  genres?: string;
  year?: string;
  initialItems: TmdbListResult[];
  initialPage?: number;
  totalPages?: number;
  emptyMessage?: string;
}) {
  const [items, setItems] = useState<CardItem[]>(() => toCardItems(initialItems));
  const [page, setPage] = useState(initialPage);
  const [maxPages, setMaxPages] = useState(
    totalPages ?? (initialItems.length > 0 ? initialPage + 20 : initialPage),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const loadMore = useCallback(async () => {
    if (loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const nextPage = page + 1;
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<TmdbPaged<TmdbListResult>>(
        `discover/${media}`,
        {
          page: nextPage,
          sort_by: sortBy,
          with_genres: combineGenres(genres),
          with_original_language: ANIME.with_original_language,
          first_air_date_year: media === "tv" ? year : undefined,
          primary_release_year: media === "movie" ? year : undefined,
        },
        controller.signal,
      );
      if (id !== reqId.current || controller.signal.aborted) return;
      setItems((prev) => {
        const seen = new Set(prev.map((p) => `${p.mediaType}:${p.id}`));
        const merged = [...prev];
        for (const card of toCardItems(data.results)) {
          const key = `${card.mediaType}:${card.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(card);
          }
        }
        return merged;
      });
      setPage(nextPage);
      setMaxPages(data.total_pages ?? nextPage);
    } catch (err) {
      if (id === reqId.current && !controller.signal.aborted) {
        setError((err as Error).message || "Could not load more titles.");
      }
    } finally {
      if (id === reqId.current && !controller.signal.aborted) setLoading(false);
    }
  }, [loading, page, media, sortBy, genres, year]);

  return (
    <div className="flex flex-col gap-8">
      {items.length === 0 && !loading ? (
        <div className="glass rounded-2xl p-10 text-center text-muted">
          {emptyMessage ?? "Nothing here yet."}
        </div>
      ) : (
        <MediaGrid items={items} />
      )}

      {loading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {error && <p className="text-center text-sm text-danger">{error}</p>}

      {page < maxPages && !loading && (
        <div className="flex justify-center">
          <Button variant="glass" onClick={loadMore}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
