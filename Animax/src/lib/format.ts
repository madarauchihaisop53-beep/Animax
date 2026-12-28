/** Small display formatters shared across pages. */

export function formatYear(date?: string | null): string {
  return date ? date.slice(0, 4) : "—";
}

export function formatDate(date?: string | null): string {
  if (!date) return "—";
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  try {
    return parsed.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: /^\d{4}-\d{2}-\d{2}$/.test(date) ? "UTC" : undefined,
    });
  } catch {
    return date;
  }
}

export function formatRuntime(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatRating(vote?: number | null): string {
  if (!vote || vote <= 0) return "NR";
  return (Math.round(vote * 10) / 10).toFixed(1);
}

export function formatClock(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** "S2 E5" for TV, "Ep 5" when the season is unknown. */
export function episodeLabel(season: number | null | undefined, episode: number): string {
  return season != null && season > 0 ? `S${season} E${episode}` : `Ep ${episode}`;
}
