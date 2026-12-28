/**
 * localStorage library — watchlist, per-episode progress, continue watching,
 * recently watched, player settings, privacy shield. No accounts, no database.
 *
 * v2 keys: mediaType is "tv" | "movie" and TV progress is keyed per
 * (show, season, episode) so seasons never collide.
 */

export const LIBRARY_CHANGED_EVENT = "animax:library-changed";

export type LibraryMediaType = "tv" | "movie";

export interface WatchlistItem {
  id: number;
  mediaType: LibraryMediaType;
  title: string;
  posterPath: string | null;
  backdropPath?: string | null;
  voteAverage?: number | null;
  year?: string;
  genres?: string[];
}

export interface ProgressEntry {
  mediaType: LibraryMediaType;
  id: number;
  season?: number;
  episode?: number;
  title: string;
  episodeTitle?: string;
  posterPath: string | null;
  backdropPath: string | null;
  currentTime: number;
  duration: number;
  percent: number;
  paused: boolean;
  ended: boolean;
  updatedAt: number;
}

export interface PlayerSettings {
  autoplayNext: boolean;
  lang: "sub" | "dub";
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  autoplayNext: true,
  lang: "sub",
};

const KEYS = {
  watchlist: "animax:v2:watchlist",
  progress: "animax:v2:progress",
  active: "animax:v2:active",
  settings: "animax:v2:player-settings",
  privacy: "animax:v2:privacy-shield",
} as const;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function emit(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(LIBRARY_CHANGED_EVENT));
}

function readJson<T>(key: string, fallback: T): T {
  const raw = storage()?.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown, opts?: { silent?: boolean }): void {
  try {
    storage()?.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded or private mode — never crash playback or UI */
    return;
  }
  if (!opts?.silent) emit();
}

/* ------------------------------- Watchlist ------------------------------- */

export function getWatchlist(): WatchlistItem[] {
  return readJson<WatchlistItem[]>(KEYS.watchlist, []);
}

export function getRawWatchlist(): string {
  return storage()?.getItem(KEYS.watchlist) ?? "";
}

export function watchlistKey(item: { id: number; mediaType: LibraryMediaType }): string {
  return `${item.mediaType}:${item.id}`;
}

export function inWatchlist(item: { id: number; mediaType: LibraryMediaType }): boolean {
  return getWatchlist().some((w) => watchlistKey(w) === watchlistKey(item));
}

export function addToWatchlist(item: WatchlistItem): void {
  const list = getWatchlist();
  if (list.some((w) => watchlistKey(w) === watchlistKey(item))) return;
  list.unshift(item);
  writeJson(KEYS.watchlist, list);
}

export function removeFromWatchlist(item: { id: number; mediaType: LibraryMediaType }): void {
  writeJson(
    KEYS.watchlist,
    getWatchlist().filter((w) => watchlistKey(w) !== watchlistKey(item)),
  );
}

/* ------------------------------- Progress -------------------------------- */

export interface ProgressRef {
  id: number;
  mediaType: LibraryMediaType;
  season?: number;
  episode?: number;
}

export function progressKey(ref: ProgressRef): string {
  if (ref.mediaType === "movie" || ref.episode == null) return `v2:${ref.mediaType}:${ref.id}:movie`;
  return `v2:${ref.mediaType}:${ref.id}:${ref.season ?? 1}x${ref.episode}`;
}

export function seriesKey(ref: ProgressRef): string {
  return `v2:${ref.mediaType}:${ref.id}`;
}

export type ProgressMap = Record<string, ProgressEntry>;

export function allProgress(): ProgressMap {
  return readJson<ProgressMap>(KEYS.progress, {});
}

/** Stable snapshot string for useSyncExternalStore. */
export function getRawProgress(): string {
  return storage()?.getItem(KEYS.progress) ?? "";
}

export function getProgress(key: string): ProgressEntry | null {
  return allProgress()[key] ?? null;
}

export function getProgressFor(ref: ProgressRef): ProgressEntry | null {
  return getProgress(progressKey(ref));
}

export function saveProgress(entry: ProgressEntry, opts?: { silent?: boolean }): void {
  const map = allProgress();
  const key = progressKey(entry);
  map[key] = entry;

  // one "active" continue-watching entry per series
  const active = readJson<Record<string, string>>(KEYS.active, {});
  const sk = seriesKey(entry);
  const prevKey = active[sk];
  const prev = prevKey && Object.hasOwn(map, prevKey) ? map[prevKey] : null;
  const shouldUpdateActive =
    prevKey !== key && !(prev && entry.ended && !prev.ended && prev.updatedAt > entry.updatedAt - 60000);

  if (shouldUpdateActive) {
    active[sk] = key;
    writeJson(KEYS.active, active, { silent: true });
  }
  // Emit at most once (mid-playback ticks pass { silent: true }).
  writeJson(KEYS.progress, map, opts);
}

export function clearProgress(ref: ProgressRef): void {
  const map = allProgress();
  delete map[progressKey(ref)];
  writeJson(KEYS.progress, map);
}

export function computeContinueWatching(): ProgressEntry[] {
  const map = allProgress();
  const active = readJson<Record<string, string>>(KEYS.active, {});
  const newestBySeries = new Map<string, { key: string; entry: ProgressEntry }>();

  for (const [key, entry] of Object.entries(map)) {
    const sk = seriesKey(entry);
    const activeKey = Object.hasOwn(active, sk) ? active[sk] : undefined;
    if (activeKey && Object.hasOwn(map, activeKey)) {
      if (activeKey !== key) continue;
      newestBySeries.set(sk, { key, entry });
      continue;
    }
    const cur = newestBySeries.get(sk);
    if (!cur || entry.updatedAt > cur.entry.updatedAt) {
      newestBySeries.set(sk, { key, entry });
    }
  }

  const out: ProgressEntry[] = [];
  for (const { entry } of newestBySeries.values()) {
    if (entry.ended || entry.percent <= 2 || entry.percent >= 95) continue;
    out.push(entry);
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getRecents(limit = 24): ProgressEntry[] {
  const map = allProgress();
  return Object.values(map)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit);
}

/* --------------------------- Player settings ----------------------------- */

export function getPlayerSettings(): PlayerSettings {
  return { ...DEFAULT_PLAYER_SETTINGS, ...readJson<Partial<PlayerSettings>>(KEYS.settings, {}) };
}

export function savePlayerSettings(settings: PlayerSettings): void {
  writeJson(KEYS.settings, settings);
}

/* ---------------------------- Privacy shield ----------------------------- */

export function getPrivacyShield(): boolean {
  const raw = storage()?.getItem(KEYS.privacy);
  return raw !== "off"; // on by default
}

export function setPrivacyShield(enabled: boolean): void {
  try {
    storage()?.setItem(KEYS.privacy, enabled ? "on" : "off");
  } catch {
    /* quota exceeded or private mode */
  }
  emit();
}

/* --------------------- Store snapshots for React ------------------------- */

export function getRawWatchlistSnapshot(): string {
  return getRawWatchlist();
}

export function getRawSettingsSnapshot(): string {
  return storage()?.getItem(KEYS.settings) ?? "";
}

export function getRawPrivacySnapshot(): string {
  return storage()?.getItem(KEYS.privacy) ?? "";
}
