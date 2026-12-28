"use client";
import { SpringIn, usePressZone } from "@/components/anim";

/**
 * Persistent watch shell: player + episode navigation + settings, driven by
 * TMDb episode data and MegaPlay playback. The shell itself is hosted by
 * WatchSurface (layout-level) so the live player survives episode changes.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MegaPlayPlayer, type PlaybackSnapshot } from "./MegaPlayPlayer";
import { PlayerSettingsPanel } from "./PlayerSettings";
import { EpisodeList } from "./EpisodeList";
import { WatchlistButton } from "@/components/content/WatchlistButton";
import { usePlayerSettings, useProgressFor } from "@/hooks/useLibrary";
import { saveProgress } from "@/lib/storage";
import type { LibraryMediaType, ProgressEntry, WatchlistItem } from "@/lib/storage";
import type { TmdbSeasonDetails, TmdbSeasonSummary } from "@/lib/tmdb";
import { episodeLabel, formatClock } from "@/lib/format";
import { registerBackHandler } from "@/lib/back";
import { useFullscreenOrientation } from "@/hooks/useFullscreenOrientation";

export interface WatchStream {
  embedId: string;
  sub: boolean;
  dub: boolean;
}

export interface WatchShellProps {
  media: { id: number; mediaType: LibraryMediaType; season?: number; episode?: number };
  title: string;
  subtitle?: string;
  overview?: string;
  posterPath: string | null;
  backdropPath: string | null;
  detailsHref: string;
  watchlistItem: WatchlistItem | null;
  /** TV only. */
  seasons?: TmdbSeasonSummary[];
  seasonData?: TmdbSeasonDetails | null;
  /** Resolved MegaPlay stream for the current episode (null = not in catalog). */
  stream: WatchStream | null;
}

export function WatchShell(props: WatchShellProps) {
  const { media, title, subtitle, overview, posterPath, backdropPath, detailsHref, watchlistItem, seasons, seasonData, stream } = props;
  const router = useRouter();
  const [settings, updateSettings] = usePlayerSettings();
  const [drawer, setDrawer] = useState<"episodes" | "settings" | null>(null);
  const [mobileNotice, setMobileNotice] = useState(false);
  useEffect(() => {
    try {
      const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile && !window.localStorage.getItem("animax:desktop-tip-dismissed")) setMobileNotice(true);
    } catch {
      // ignore
    }
  }, []);
  useFullscreenOrientation();
  const playerRef = useRef<HTMLDivElement>(null);
  const playerReloadRef = useRef<(() => void) | null>(null);
  const toggleFullscreen = useCallback(() => {
    const el = playerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
  }, []);
  const lastNavRef = useRef<string | null>(null);

  const isTv = media.mediaType === "tv" && media.episode != null;
  const season = media.season ?? 1;
  const episode = media.episode;

  useEffect(() => {
    lastNavRef.current = null;
    setDrawer(null);
  }, [media.id, media.mediaType, season, episode]);

  const priorProgress: ProgressEntry | null = useProgressFor(
    isTv
      ? { id: media.id, mediaType: "tv", season, episode: episode! }
      : { id: media.id, mediaType: "movie" },
  );

  // Flat episode list of the current season for prev/next.
  const episodes = useMemo(() => seasonData?.episodes ?? [], [seasonData]);
  const idx = isTv ? episodes.findIndex((e) => e.episode_number === episode) : -1;
  const prevEp = idx > 0 ? episodes[idx - 1] : null;
  const nextEp = idx >= 0 && idx < episodes.length - 1 ? episodes[idx + 1] : null;

  // Next episode across season boundary.
  const crossNext = useMemo(() => {
    if (!isTv || nextEp || !seasons) return null;
    const playable = seasons.filter((s) => s.episode_count > 0 && s.season_number > 0).sort((a, b) => a.season_number - b.season_number);
    const i = playable.findIndex((s) => s.season_number === season);
    const ns = i >= 0 ? playable[i + 1] : null;
    return ns ? { season: ns.season_number, episode: 1 } : null;
  }, [isTv, nextEp, seasons, season]);

  const gotoEpisode = useCallback(
    (s: number, e: number, replace = false) => {
      const target = `/watch/tv/${media.id}/${s}/${e}`;
      if (lastNavRef.current === target) return;
      lastNavRef.current = target;
      setDrawer(null);
      if (replace) router.replace(target);
      else router.push(target);
    },
    [media.id, router],
  );

  // Real playback events → throttled localStorage progress.
  // Snapshots live in a ref (never state) so playback ticks cause ZERO React
  // re-renders; saves are silent to avoid global store churn mid-playback.
  const lastSaveRef = useRef(0);
  const lastSnapRef = useRef<PlaybackSnapshot | null>(null);
  const handleProgress = useCallback(
    (snap: PlaybackSnapshot) => {
      lastSnapRef.current = snap;
      const now = Date.now();
      if (now - lastSaveRef.current < 5000 && snap.percent < 98) return;
      lastSaveRef.current = now;
      saveProgress({
        mediaType: media.mediaType,
        id: media.id,
        season: isTv ? season : undefined,
        episode: isTv ? episode : undefined,
        title,
        episodeTitle: subtitle,
        posterPath,
        backdropPath,
        currentTime: snap.currentTime,
        duration: snap.duration,
        percent: snap.percent,
        paused: false,
        ended: false,
        updatedAt: now,
      }, { silent: true });
    },
    [media.id, media.mediaType, isTv, season, episode, title, subtitle, posterPath, backdropPath],
  );

  const handleComplete = useCallback(() => {
    const now = Date.now();
    const last = lastSnapRef.current;
    saveProgress({
      mediaType: media.mediaType,
      id: media.id,
      season: isTv ? season : undefined,
      episode: isTv ? episode : undefined,
      title,
      episodeTitle: subtitle,
      posterPath,
      backdropPath,
      currentTime: last?.duration && last.duration > 0 ? last.duration : 0,
      duration: last?.duration ?? 0,
      percent: 100,
      paused: false,
      ended: true,
      updatedAt: now,
    });
    if (settings.autoplayNext) {
      if (nextEp) gotoEpisode(season, nextEp.episode_number, true);
      else if (crossNext) gotoEpisode(crossNext.season, crossNext.episode, true);
    }
    // lastSnapRef replaces priorProgress here: a stable identity keeps the
    // player's message listener subscribed exactly once per stream.
  }, [media.id, media.mediaType, isTv, season, episode, title, subtitle, posterPath, backdropPath, settings.autoplayNext, nextEp, crossNext, gotoEpisode]);

  // Back closes drawers first, then leaves the player.
  useEffect(() => {
    return registerBackHandler(() => {
      if (drawer) {
        setDrawer(null);
        return true;
      }
      return false;
    });
  }, [drawer]);

  const resumeHint =
    priorProgress && !priorProgress.ended && priorProgress.percent > 2 && priorProgress.percent < 95
      ? `You stopped at ${formatClock(priorProgress.currentTime)} — playback starts from the beginning (the embed player has no seek).`
      : null;

  const shellRef = useRef<HTMLDivElement | null>(null);
  usePressZone(shellRef);

  return (
    <div ref={shellRef} className="mx-auto w-full max-w-[1800px] px-3 pb-10 pt-3 sm:px-6 lg:px-10">
      {/* Top bar */}
      <div className="flex items-center gap-3 py-3">
        <Link
          href={detailsHref}
          data-tv-focus
          className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white hover:bg-white/16"
        >
          <span aria-hidden>←</span> Back
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-white sm:text-2xl">
            {title}
            {isTv && <span className="ml-2 text-accent">{episodeLabel(season, episode!)}</span>}
          </h1>
          {subtitle && <p className="truncate text-xs text-muted sm:text-sm">{subtitle}</p>}
        </div>
        {watchlistItem && <WatchlistButton item={watchlistItem} />}
      </div>

      {/* Player */}
      <div ref={playerRef} className={stream ? "w-full" : "relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10"}>
        {stream ? (
          <MegaPlayPlayer
            embedId={stream.embedId}
            lang={settings.lang}
            title={title}
            episodeTitle={subtitle}
            onProgress={handleProgress}
            onComplete={handleComplete}
            reloadRef={playerReloadRef}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="text-5xl">🎞️</span>
            <p className="text-lg font-semibold text-white">No stream for this episode yet</p>
            <p className="max-w-md text-sm text-muted">
              The stream catalog didn&apos;t return this episode — that&apos;s usually
              temporary (the upstream catalog is briefly busy). Try again in a
              moment, or switch to the dubbed version below.
            </p>
            <button
              data-tv-focus
              onClick={() => router.refresh()}
              className="app-button btn-gradient px-5 py-2.5 text-sm font-semibold"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      {mobileNotice && (
        <SpringIn className="mt-3 flex items-start gap-2.5 rounded-2xl border border-star/35 bg-star/[0.07] px-4 py-3 text-xs font-semibold text-star">
          <span aria-hidden className="mt-0.5">💡</span>
          <span className="flex-1 leading-snug">
            Constant pauses on phone? Open your browser menu and enable{" "}
            <strong>&quot;Desktop site&quot;</strong> — the video provider&apos;s mobile player
            stutters on cellular; the desktop player is smooth (tested). Your speed
            is not the issue.
          </span>
          <button
            data-tv-focus
            aria-label="Dismiss"
            onClick={() => {
              setMobileNotice(false);
              try { window.localStorage.setItem("animax:desktop-tip-dismissed", "1"); } catch {}
            }}
            className="shrink-0 rounded-full border border-star/40 px-2.5 py-0.5 text-[11px] font-bold text-star hover:bg-star hover:text-black"
          >
            ✕
          </button>
        </SpringIn>
      )}
      {resumeHint && <p className="mt-3 text-xs text-muted">{resumeHint}</p>}

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isTv && (
          <>
            <button
              data-tv-focus
              disabled={!prevEp}
              onClick={() => prevEp && gotoEpisode(season, prevEp.episode_number)}
              className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/16 disabled:opacity-40"
            >
              <span aria-hidden>◀</span> Previous episode
            </button>
            <button
              data-tv-focus
              disabled={!nextEp && !crossNext}
              onClick={() => {
                if (nextEp) gotoEpisode(season, nextEp.episode_number);
                else if (crossNext) gotoEpisode(crossNext.season, crossNext.episode);
              }}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors disabled:opacity-40 ${
                nextEp || crossNext
                  ? "bg-accent text-[#1a1206] hover:brightness-110"
                  : "glass text-white"
              }`}
            >
              Next episode <span aria-hidden>▶</span>
            </button>
            <button
              data-tv-focus
              onClick={() => setDrawer(drawer === "episodes" ? null : "episodes")}
              className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/16"
            >
              <span aria-hidden>☰</span> Episodes
            </button>
          </>
        )}
        <button
          data-tv-focus
          onClick={toggleFullscreen}
          className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/16"
        >
          <span aria-hidden>⛶</span> Fullscreen
        </button>
        <button
          data-tv-focus
          onClick={() => setDrawer(drawer === "settings" ? null : "settings")}
          className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/16"
        >
          <span aria-hidden>⚙</span> Player settings
        </button>
        <button
          data-tv-focus
          onClick={() => playerReloadRef.current?.()}
          className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/16"
          title="Reload the player if the stream stalls"
        >
          <span aria-hidden>↻</span> Reload player
        </button>
      </div>

      {/* Drawers */}
      {drawer === "episodes" && isTv && (
        <div className="glass-strong mt-4 rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Episodes</h2>
            <button
              data-tv-focus
              onClick={() => setDrawer(null)}
              className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-white/90 hover:bg-white/10"
            >
              Close
            </button>
          </div>
          <EpisodeList
            tvId={media.id}
            seasons={seasons ?? []}
            currentSeason={season}
            currentEpisode={episode}
            seasonData={seasonData}
            onPlay={(s, e) => gotoEpisode(s, e)}
          />
        </div>
      )}
      {drawer === "settings" && (
        <div className="glass-strong mt-4 rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Player settings</h2>
            <button
              data-tv-focus
              onClick={() => setDrawer(null)}
              className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-white/90 hover:bg-white/10"
            >
              Close
            </button>
          </div>
          <PlayerSettingsPanel settings={settings} onChange={updateSettings} />
        </div>
      )}

      {overview && (
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted">{overview}</p>
      )}
      <p className="mt-3 text-xs text-muted">
        Tip: press OK on the player for its own controls (quality, speed, subtitles). Remote Back
        closes panels first, then leaves the player.
      </p>
    </div>
  );
}
