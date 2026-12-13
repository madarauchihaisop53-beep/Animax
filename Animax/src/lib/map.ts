/** Map Anikoto catalogue rows into UI card items (shared by server and client). */

import type { AnikotoRow } from "./anikoto";
import { parseSeason, seasonSubtitle } from "./seasons";

export interface CardItem {
  id: number;
  mediaType: "anime";
  title: string;
  posterPath: string | null;
  voteAverage: number;
  year?: string;
  subtitle?: string;
  /** Anikoto terms_by_type.type[0]: TV / Movie / OVA / ONA / Special … */
  type?: string;
  progressPercent?: number;
  href?: string;
}

export function toCardItem(item: AnikotoRow): CardItem | null {
  if (!item || typeof item.id !== "number" || !item.title) return null;
  const score = Number(item.score);
  const season = parseSeason(item.title, item.alternative);
  return {
    id: item.id,
    mediaType: "anime",
    title: item.title,
    posterPath: item.poster ?? null,
    voteAverage: Number.isFinite(score) ? score : 0,
    year: item.year ? String(item.year) : undefined,
    subtitle: seasonSubtitle(season, item.year ? String(item.year) : undefined) || undefined,
    type: item.terms_by_type?.type?.[0],
  };
}

export function toCardItems(items: AnikotoRow[]): CardItem[] {
  return items.map((i) => toCardItem(i)).filter((i): i is CardItem => i !== null);
}

export function titleOf(row: AnikotoRow): string {
  return row.title || row.native || row.alternative || "Untitled";
}

export function yearOf(row: AnikotoRow): string | undefined {
  return row.year ? String(row.year) : undefined;
}

export function scoreOf(row: AnikotoRow): number {
  const s = Number(row.score);
  return Number.isFinite(s) ? s : 0;
}
