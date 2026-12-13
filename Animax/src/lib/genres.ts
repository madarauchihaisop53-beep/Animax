/** TMDB genre helpers (client-safe). */

import type { TmdbListResult } from "./tmdb";

export interface Genre {
  id: number;
  name: string;
}

/** TV + movie genres merged (anime lives in both). */
export const GENRES: Genre[] = [
  { id: 16, name: "Animation" },
  { id: 10759, name: "Action & Adventure" },
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10762, name: "Kids" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Sci-Fi & Fantasy" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

const GENRE_NAMES = new Map(GENRES.map((g) => [g.id, g.name]));

export function genreName(id: number): string {
  return GENRE_NAMES.get(id) ?? "";
}

export function genreNames(ids: number[] | undefined): string[] {
  return (ids ?? []).map(genreName).filter(Boolean);
}

/** Genre set across a pooled row list (for chips). */
export function collectGenres(rows: TmdbListResult[]): Genre[] {
  const seen = new Map<number, number>();
  for (const r of rows) {
    for (const id of r.genre_ids ?? []) {
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
  }
  return GENRES.filter((g) => seen.has(g.id));
}
