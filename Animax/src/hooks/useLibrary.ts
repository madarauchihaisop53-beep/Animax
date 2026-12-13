/**
 * React hooks over the localStorage library (useSyncExternalStore-based,
 * so every consumer re-renders on library changes from any tab).
 */

"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  LIBRARY_CHANGED_EVENT,
  type LibraryMediaType,
  type PlayerSettings,
  type ProgressEntry,
  type ProgressRef,
  type WatchlistItem,
  addToWatchlist,
  computeContinueWatching,
  getPlayerSettings,
  getPrivacyShield,
  getProgressFor,
  getRawProgress,
  getRawSettingsSnapshot,
  getRawPrivacySnapshot,
  getRawWatchlistSnapshot,
  getRecents,
  getWatchlist,
  progressKey,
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

export function useWatchlist(): WatchlistItem[] {
  const raw = useSyncExternalStore(subscribe, getRawWatchlistSnapshot, () => EMPTY);
  void raw; // resubscribe trigger
  return getWatchlist();
}

export function useIsInWatchlist(item: { id: number; mediaType: LibraryMediaType }): boolean {
  useSyncExternalStore(subscribe, getRawWatchlistSnapshot, () => EMPTY);
  return getWatchlist().some((w) => watchlistKey(w) === watchlistKey(item));
}

export function useWatchlistToggle(item: WatchlistItem | null) {
  const present = useIsInWatchlist(item ?? { id: -1, mediaType: "tv" });
  const toggle = useCallback(() => {
    if (!item) return;
    if (present) removeFromWatchlist(item);
    else addToWatchlist(item);
  }, [item, present]);
  return { inList: present, toggle, enabled: !!item };
}

export function useContinueWatching(): ProgressEntry[] {
  useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return computeContinueWatching();
}

export function useRecentlyWatched(): ProgressEntry[] {
  useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return getRecents();
}

export function useProgressFor(ref: ProgressRef | null): ProgressEntry | null {
  useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  return ref ? getProgressFor(ref) : null;
}

/** Most recently watched episode of a show (any season). */
export function useLatestForSeries(mediaType: LibraryMediaType, id: number): ProgressEntry | null {
  useSyncExternalStore(subscribe, getRawProgress, () => EMPTY);
  const entries = getRecents(200).filter((e) => e.id === id && e.mediaType === mediaType);
  return entries[0] ?? null;
}

export function usePlayerSettings(): [PlayerSettings, (patch: Partial<PlayerSettings>) => void] {
  useSyncExternalStore(subscribe, getRawSettingsSnapshot, () => EMPTY);
  const settings = getPlayerSettings();
  const update = useCallback((patch: Partial<PlayerSettings>) => {
    savePlayerSettings({ ...getPlayerSettings(), ...patch });
  }, []);
  return [settings, update];
}

export function usePrivacyShield(): [boolean, (on: boolean) => void] {
  useSyncExternalStore(subscribe, getRawPrivacySnapshot, () => EMPTY);
  const set = useCallback((on: boolean) => setPrivacyShield(on), []);
  return [getPrivacyShield(), set];
}

export { saveProgress };
