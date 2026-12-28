/**
 * React hooks over the localStorage library (useSyncExternalStore-based,
 * so every consumer re-renders on library changes from any tab).
 */

"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  LIBRARY_CHANGED_EVENT,
  type LibraryMediaType,
  type PlayerSettings,
  type ProgressEntry,
  type ProgressRef,
  type WatchlistItem,
  addToWatchlist,
  computeContinueWatching,
  DEFAULT_PLAYER_SETTINGS,
  getPlayerSettings,
  getProgressFor,
  getRawProgress,
  getRawSettingsSnapshot,
  getRawPrivacySnapshot,
  getRawWatchlistSnapshot,
  getRecents,
  getWatchlist,
  savePlayerSettings,
  saveProgress,
  removeFromWatchlist,
  setPrivacyShield,
  watchlistKey,
} from "@/lib/storage";

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

const EMPTY = "";
const EMPTY_WATCHLIST: WatchlistItem[] = [];
const EMPTY_PROGRESS: ProgressEntry[] = [];

export function useWatchlist(): WatchlistItem[] {
  const raw = useSyncExternalStore(subscribe, getRawWatchlistSnapshot, () => EMPTY);
  return useMemo(() => (raw ? getWatchlist() : EMPTY_WATCHLIST), [raw]);
}

export function useIsInWatchlist(item: { id: number; mediaType: LibraryMediaType }): boolean {
  const list = useWatchlist();
  const key = watchlistKey(item);
  return useMemo(() => list.some((w) => watchlistKey(w) === key), [list, key]);
}

const NULL_WATCHLIST_REF: { id: number; mediaType: LibraryMediaType } = { id: -1, mediaType: "tv" };

export function useWatchlistToggle(item: WatchlistItem | null) {
  const present = useIsInWatchlist(item ?? NULL_WATCHLIST_REF);
  const toggle = useCallback(() => {
    if (!item) return;
    if (present) removeFromWatchlist(item);
    else addToWatchlist(item);
  }, [item, present]);
  return { inList: present, toggle, enabled: !!item };
}

export function useContinueWatching(): ProgressEntry[] {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return useMemo(() => (raw ? computeContinueWatching() : EMPTY_PROGRESS), [raw]);
}

export function useRecentlyWatched(): ProgressEntry[] {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return useMemo(() => (raw ? getRecents() : EMPTY_PROGRESS), [raw]);
}

export function useProgressFor(ref: ProgressRef | null): ProgressEntry | null {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  const id = ref?.id;
  const mediaType = ref?.mediaType;
  const season = ref?.season;
  const episode = ref?.episode;
  return useMemo(
    () => (raw && id != null && mediaType ? getProgressFor({ id, mediaType, season, episode }) : null),
    [raw, id, mediaType, season, episode],
  );
}

/** Most recently watched episode of a show (any season). */
export function useLatestForSeries(mediaType: LibraryMediaType, id: number): ProgressEntry | null {
  const raw = useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return useMemo(() => {
    if (!raw) return null;
    const entries = getRecents(200).filter((e) => e.id === id && e.mediaType === mediaType);
    return entries[0] ?? null;
  }, [raw, mediaType, id]);
}

export function usePlayerSettings(): [PlayerSettings, (patch: Partial<PlayerSettings>) => void] {
  const raw = useSyncExternalStore(subscribe, getRawSettingsSnapshot, () => EMPTY);
  const settings = useMemo(() => (raw ? getPlayerSettings() : DEFAULT_PLAYER_SETTINGS), [raw]);
  const update = useCallback((patch: Partial<PlayerSettings>) => {
    savePlayerSettings({ ...getPlayerSettings(), ...patch });
  }, []);
  return [settings, update];
}

export function usePrivacyShield(): [boolean, (on: boolean) => void] {
  const raw = useSyncExternalStore(subscribe, getRawPrivacySnapshot, () => EMPTY);
  const enabled = raw !== "off";
  const set = useCallback((on: boolean) => setPrivacyShield(on), []);
  return [enabled, set];
}

export { saveProgress };
