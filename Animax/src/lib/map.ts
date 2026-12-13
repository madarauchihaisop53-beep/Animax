/** Map TMDb list results into UI card items (shared by server and client). */

import type { TmdbListResult, MediaType } from "./tmdb";

export interface CardItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  voteAverage: number;
  year?: string;
  subtitle?: string;
  type?: string;
  progressPercent?: number;
  href?: string;
}

export function titleOf(item: TmdbListResult): string {
  return item.title || item.name || "Untitled";
}

export function yearOf(item: TmdbListResult): string | undefined {
  const d = item.release_date || item.first_air_date || "";
  return d ? d.slice(0, 4) : undefined;
}

export function mediaTypeOf(item: TmdbListResult): MediaType | null {
  if (item.media_type === "movie" || item.media_type === "tv") return item.media_type;
  if (item.title || item.release_date) return "movie";
  if (item.name || item.first_air_date) return "tv";
  return null;
}

export function hrefOf(item: TmdbListResult): string {
  return mediaTypeOf(item) === "movie" ? `/movie/${item.id}` : `/series/${item.id}`;
}

export function toCardItem(item: TmdbListResult): CardItem | null {
  const mt = mediaTypeOf(item);
  if (!item || !mt || !item.id) return null;
  return {
    id: item.id,
    mediaType: mt,
    title: titleOf(item),
    posterPath: item.poster_path ?? null,
    voteAverage: item.vote_average ?? 0,
    year: yearOf(item),
    type: mt === "movie" ? "Movie" : "TV",
    href: hrefOf(item),
  };
}

export function toCardItems(items: TmdbListResult[]): CardItem[] {
  return items.map((i) => toCardItem(i)).filter((i): i is CardItem => i !== null);
}
