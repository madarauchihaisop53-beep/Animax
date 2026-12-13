/**
 * Anikoto models each season of a show as its OWN catalog row
 * ("Black Clover Season 2", "Ranma ½ (2024) Season 3"), with episodes
 * numbered from 1 within that row. These helpers make the season context
 * explicit in the UI and link sibling entries of the same franchise.
 */

export interface SeasonInfo {
  /** Display label, e.g. "Season 2", "Final Season", "Part 2". */
  seasonLabel: string | null;
  /** Numeric season when known (for "S2 E1" style tags). */
  seasonNumber: number | null;
  /** Short tag for episode labels, e.g. "S2". */
  seasonTag: string | null;
  /** Title with season markers removed, display form. */
  baseTitle: string;
  /** Normalized base key for family matching. */
  baseKey: string;
}

const MARKERS: { re: RegExp; label: (m: RegExpMatchArray) => string; num?: (m: RegExpMatchArray) => number }[] = [
  { re: /\bfinal\s+season\b/i, label: () => "Final Season" },
  { re: /\bseason\s*(\d+)\b/i, label: (m) => `Season ${m[1]}`, num: (m) => Number(m[1]) },
  { re: /\b(\d+)(?:st|nd|rd|th)\s+season\b/i, label: (m) => `Season ${m[1]}`, num: (m) => Number(m[1]) },
  { re: /\bpart\s*(\d+)\b/i, label: (m) => `Part ${m[1]}`, num: (m) => Number(m[1]) },
  { re: /\bcour\s*(\d+)\b/i, label: (m) => `Cour ${m[1]}`, num: (m) => Number(m[1]) },
];

function parseOne(raw: string | null | undefined): { label: string; num: number | null; rest: string } | null {
  const t = (raw ?? "").trim();
  if (!t) return null;
  for (const { re, label, num } of MARKERS) {
    const m = t.match(re);
    if (m) {
      const rest = t.replace(m[0], " ").replace(/\s*[:\-–—]\s*$/, "").replace(/\s{2,}/g, " ").trim();
      return { label: label(m), num: num ? num(m) : null, rest };
    }
  }
  return null;
}

export function parseSeason(title: string | null | undefined, alternative?: string | null): SeasonInfo {
  const hit = parseOne(title) ?? parseOne(alternative);
  const baseSource = hit?.rest || (title ?? "").trim();
  const baseTitle = baseSource.replace(/\s*[:\-–—]\s*$/, "").trim() || (title ?? "").trim();
  const baseKey = baseTitle
    .toLowerCase()
    .replace(/[:,\-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    seasonLabel: hit?.label ?? null,
    seasonNumber: hit?.num ?? null,
    seasonTag: hit?.num != null ? `S${hit.num}` : null,
    baseTitle,
    baseKey,
  };
}

/** Do two franchise base keys refer to the same family? */
export function sameFamily(a: string, b: string): boolean {
  if (!a || !b) return false;
  return a === b || a.startsWith(b + " ") || b.startsWith(a + " ");
}

/** Card subtitle fragment like "Season 2 · 2026". */
export function seasonSubtitle(info: SeasonInfo, year?: string | null): string {
  const parts = [info.seasonLabel, year].filter(Boolean);
  return parts.join(" · ");
}
