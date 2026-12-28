import { describe, expect, it, vi, beforeEach } from "vitest";
import { formatClock, formatDate, formatRating, formatRuntime, episodeLabel } from "../format";
import { toCardItem, mediaTypeOf, yearOf } from "../map";
import { megaplayEmbedUrl, parseMegaPlayMessage } from "../megaplay";
import { createOrientationManager } from "../orientation";
import { classifyExternalUrl, isAlwaysAllowedHost, isTrackerHost } from "../privacy-rules";
import { parseSeason, sameFamily } from "../seasons";
import { pickNext } from "../spatial";
import {
  addToWatchlist,
  clearProgress,
  computeContinueWatching,
  getProgressFor,
  getWatchlist,
  removeFromWatchlist,
  saveProgress,
} from "../storage";

describe("format", () => {
  it("formats dates safely without shifting date-only strings", () => {
    expect(formatDate("2026-01-01")).toBe("Jan 1, 2026");
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatDate(null)).toBe("—");
  });

  it("formats runtime, rating, clock, and episode labels", () => {
    expect(formatRuntime(125)).toBe("2h 5m");
    expect(formatRuntime(45)).toBe("45m");
    expect(formatRating(8.46)).toBe("8.5");
    expect(formatRating(0)).toBe("NR");
    expect(formatClock(3661)).toBe("1:01:01");
    expect(formatClock(-5)).toBe("0:00");
    expect(episodeLabel(2, 5)).toBe("S2 E5");
    expect(episodeLabel(null, 5)).toBe("Ep 5");
  });
});

describe("map", () => {
  it("maps tv and movie items to cards", () => {
    const tv = {
      id: 1,
      name: "Frieren",
      poster_path: "/p.jpg",
      backdrop_path: null,
      overview: "",
      vote_average: 9.1,
      vote_count: 100,
      first_air_date: "2023-09-29",
    };
    expect(mediaTypeOf(tv)).toBe("tv");
    expect(yearOf(tv)).toBe("2023");
    expect(toCardItem(tv)?.href).toBe("/series/1");
  });
});

describe("megaplay", () => {
  it("builds safe embed URLs", () => {
    expect(megaplayEmbedUrl("abc/123", "sub")).toBe(
      "https://megaplay.buzz/stream/s-2/abc%2F123/sub",
    );
  });

  it("validates https origin and sanitizes numeric payloads", () => {
    expect(parseMegaPlayMessage({ event: "complete" }, "http://megaplay.buzz")).toBeNull();
    expect(parseMegaPlayMessage({ event: "complete" }, "https://evil.example")).toBeNull();
    expect(parseMegaPlayMessage({ event: "time", time: -10, duration: Infinity, percent: 150 }, "https://megaplay.buzz")).toEqual({
      kind: "time",
      time: 0,
      duration: 0,
      percent: 100,
    });
    expect(parseMegaPlayMessage(JSON.stringify({ type: "watching-log", currentTime: 42, duration: 120 }), "https://www.megaplay.buzz")).toEqual({
      kind: "watching-log",
      currentTime: 42,
      duration: 120,
    });
  });
});

describe("privacy-rules", () => {
  it("blocks known trackers and allows playback/metadata hosts", () => {
    expect(isTrackerHost("stats.google-analytics.com")).toBe(true);
    expect(isTrackerHost("rlcdn.com")).toBe(true);
    expect(isAlwaysAllowedHost("megaplay.buzz")).toBe(true);
    expect(isAlwaysAllowedHost("api.themoviedb.org")).toBe(true);
    expect(isAlwaysAllowedHost("anikotoapi.site")).toBe(true);
  });

  it("flags dangerous URL schemes and phishing hosts", () => {
    expect(classifyExternalUrl("javascript:alert(1)", "https://animax.app").safe).toBe(false);
    expect(classifyExternalUrl("javascript:alert(1)", "https://animax.app").reasons).toContain("dangerous-scheme");
    expect(classifyExternalUrl("http://192.168.1.5/test", "https://animax.app").safe).toBe(false);
    expect(classifyExternalUrl("https://example.com/ok", "https://animax.app").safe).toBe(true);
  });
});

describe("seasons & spatial & orientation", () => {
  it("parses season markers and franchise matching", () => {
    const s2 = parseSeason("Black Clover Season 2");
    expect(s2.seasonNumber).toBe(2);
    expect(s2.baseKey).toBe("black clover");
    expect(sameFamily(s2.baseKey, "black clover")).toBe(true);
  });

  it("picks closest spatial neighbor", () => {
    const cur = { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 };
    const right = { value: "right", rect: { left: 120, top: 0, right: 220, bottom: 100, width: 100, height: 100 } };
    const far = { value: "far", rect: { left: 300, top: 0, right: 400, bottom: 100, width: 100, height: 100 } };
    expect(pickNext(cur, [far, right], "right")).toBe("right");
  });

  it("locks orientation only on coarse pointer and unlocks on exit", () => {
    const lock = vi.fn().mockResolvedValue(undefined);
    const unlock = vi.fn();
    const mgr = createOrientationManager({ orientation: { lock, unlock }, coarsePointer: () => true });
    mgr.onFullscreenChange(true);
    expect(lock).toHaveBeenCalledWith("landscape");
    expect(mgr.isLocked()).toBe(true);
    mgr.onFullscreenChange(false);
    expect(unlock).toHaveBeenCalledTimes(1);
    expect(mgr.isLocked()).toBe(false);
  });
});

describe("storage", () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
  };

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: mockLocalStorage,
      dispatchEvent: vi.fn(),
    });
  });

  it("manages watchlist add/remove cleanly", () => {
    addToWatchlist({ id: 10, mediaType: "tv", title: "Show", posterPath: null });
    addToWatchlist({ id: 10, mediaType: "tv", title: "Show", posterPath: null });
    expect(getWatchlist()).toHaveLength(1);
    removeFromWatchlist({ id: 10, mediaType: "tv" });
    expect(getWatchlist()).toHaveLength(0);
  });

  it("saves progress with a single event and picks newest entry after clear", () => {
    const dispatch = window.dispatchEvent as ReturnType<typeof vi.fn>;
    saveProgress({
      mediaType: "tv",
      id: 7,
      season: 1,
      episode: 1,
      title: "Demo",
      posterPath: null,
      backdropPath: null,
      currentTime: 100,
      duration: 1000,
      percent: 10,
      paused: false,
      ended: false,
      updatedAt: 1000,
    });
    expect(dispatch).toHaveBeenCalledTimes(1);

    saveProgress({
      mediaType: "tv",
      id: 7,
      season: 1,
      episode: 2,
      title: "Demo",
      posterPath: null,
      backdropPath: null,
      currentTime: 500,
      duration: 1000,
      percent: 50,
      paused: false,
      ended: false,
      updatedAt: 2000,
    });
    expect(getProgressFor({ id: 7, mediaType: "tv", season: 1, episode: 2 })?.percent).toBe(50);
    clearProgress({ id: 7, mediaType: "tv", season: 1, episode: 2 });
    const cw = computeContinueWatching();
    expect(cw).toHaveLength(1);
    expect(cw[0].episode).toBe(1);
  });
});
