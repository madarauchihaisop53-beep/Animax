/**
 * Genre helpers — Anikoto attaches genre names per row (`terms_by_type.genre`),
 * so genres are aggregated from the visible catalogue instead of a static ID
 * table. Safe for client and server code.
 */

import type { AnikotoTerms } from "./anikoto";

export interface Genre {
  name: string;
  count?: number;
}

export function rowGenres(terms?: AnikotoTerms): string[] {
  return terms?.genre?.filter((g): g is string => !!g) ?? [];
}

/** Aggregate genre counts across rows, most frequent first. */
export function collectGenres(rows: { terms_by_type?: AnikotoTerms }[]): Genre[] {
  const counts = new Map<string, number>();
  for (const r of rows) {
    for (const g of rowGenres(r.terms_by_type)) {
      counts.set(g, (counts.get(g) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0) || a.name.localeCompare(b.name));
}

/** Client-side sort options for browse grids (the catalogue exposes no sort). */
export const SORT_OPTIONS = [
  { value: "updated", label: "Recently updated" },
  { value: "score", label: "Highest rated" },
  { value: "year", label: "Newest first" },
  { value: "title", label: "A–Z" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];
