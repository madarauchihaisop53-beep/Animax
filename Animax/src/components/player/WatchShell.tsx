"use client";

/**
 * Watch page shell: MegaPlay player + TV-friendly controls.
 * Used by /watch/[id]/[episode].
 *
 * Progress is recorded ONLY from the player's real postMessage events
 * (time / watching-log / complete), throttled to one write per few seconds.
 */

import Image from "next/image";
import { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { AnikotoEpisode } from "@/lib/anikoto";
import { imageUrl } from "@/lib/images";
import { episodeLabel, formatClock } from "@/lib/format";
import { usePlayerSettings, useProgressFor } from "@/hooks/useLibrary";
import { useFullscreenOrientation } from "@/hooks/useFullscreenOrientation";
import { registerBackHandler } from "@/lib/back";
import { saveProgress } from "@/lib/storage";
import { MegaPlayPlayer, type PlaybackSnapshot } from "./MegaPlayPlayer";
import { PlayerSettingsPanel } from "./PlayerSettings";
import { EpisodeList } from "./EpisodeList";
import { WatchlistButton } from "@/components/content/WatchlistButton";
import type { WatchlistItem } from "@/lib/storage";

export interface SeriesContext {
  seriesId: number;
  episodes: AnikotoEpisode[];
  currentEpisode: number;
}

export interface WatchShellProps {
  /** Episode label override, e.g. "S2 E45" when the entry is a known season. */
  episodeTag?: string;
  media: { id: number; episode: number };
  title: string;
  subtitle?: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  detailsHref: string;
  series?: SeriesContext;
  watchlistItem?: WatchlistItem;
}

export function WatchShell(props: WatchShellProps) {
  const { episodeTag, media, title, subtitle, overview, posterPath, backdropPath, detailsHref, series } = props;
  const router = useRouter();
  const [settings, updateSettings] = usePlayerSettings();
  const [drawer, setDrawer] = useState<"episodes" | "settings" | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastNavRef = useRef<string>("");
  const lastSaveRef = useRef<number>(0);

  const priorProgress = useProgressFor({ id: media.id, episode: media.episode });

  // Mobile: fullscreen → landscape, exit/navigate away → portrait.
  useFullscreenOrientation();

  // Drawers intercept Back/Esc before browser history.
  useEffect(() => {
    return registerBackHandler(() => {
      if (drawer) {
        setDrawer(null);
        return true;
      }
      return false;
    });
  }, [drawer]);

  const sortedEpisodes = useMemo(
    () => (series ? [...series.episodes].sort((a, b) => a.number - b.number) : []),
    [series],
  );

  const nav = useMemo(() => {
    if (!series) return { prev: null, next: null };
    const idx = sortedEpisodes.findIndex((e) => e.number === series.currentEpisode);
    return {
      prev: idx > 0 ? sortedEpisodes[idx - 1].number : null,
      next: idx >= 0 && idx < sortedEpisodes.length - 1 ? sortedEpisodes[idx + 1].number : null,
    };
  }, [series, sortedEpisodes]);

  const gotoEpisode = useCallback(
    (episode: number, replace = false) => {
      const target = `/watch/${media.id}/${episode}`;
      if (lastNavRef.current === target) return;
      lastNavRef.current = target;
      setDrawer(null);
      if (replace) router.replace(target);
      else router.push(target);
    },
    [media.id, router],
  );

  // Real playback events → throttled localStorage progress.
  const handleProgress = useCallback(
    (snap: PlaybackSnapshot) => {
      const now = Date.now();
      if (now - lastSaveRef.current < 5000 && snap.percent < 98) return;
      lastSaveRef.current = now;
      saveProgress({
        mediaType: "anime",
        id: media.id,
        episode: media.episode,
        title,
        episodeTitle: subtitle,
        posterPath: posterPath ?? null,
        backdropPath: backdropPath ?? null,
        currentTime: snap.currentTime,
        duration: snap.duration,
        percent: snap.percent,
        paused: false,
        ended: false,
        updatedAt: now,
      });
    },
    [media.id, media.episode, title, subtitle, posterPath, backdropPath],
  );

  const handleComplete = useCallback(() => {
    const now = Date.now();
    const last = priorProgress;
    saveProgress({
      mediaType: "anime",
      id: media.id,
      episode: media.episode,
      title,
      episodeTitle: subtitle,
      posterPath: posterPath ?? null,
      backdropPath: backdropPath ?? null,
      currentTime: last?.duration && last.duration > 0 ? last.duration : 0,
      duration: last?.duration ?? 0,
      percent: 100,
      paused: false,
      ended: true,
      updatedAt: now,
    });
    if (settings.autoplayNext && nav.next != null) {
      gotoEpisode(nav.next, true);
    }
  }, [media.id, media.episode, title, subtitle, posterPath, backdropPath, settings.autoplayNext, nav.next, gotoEpisode, priorProgress]);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.().catch(() => {
        /* browser/permissions may deny — the player keeps its own fullscreen control */
      });
    }
  };

  return (
    <div ref={containerRef} className="min-h-screen bg-ink">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-gradient-to-b from-black via-black/80 to-transparent">
        <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <button
            data-tv-focus
            onClick={() => router.push(detailsHref)}
            className="glass rounded-xl px-4 py-2.5 font-semibold text-white hover:bg-white/20"
          >
            ← Back
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold text-white sm:text-2xl">
              {title}
              <span className="ml-2 text-accent">{episodeTag ?? episodeLabel(media.episode)}</span>
            </h1>
            {subtitle && <p className="truncate text-sm text-zinc-300">{subtitle}</p>}
          </div>
          {props.watchlistItem && <WatchlistButton item={props.watchlistItem} size="sm" />}
        </div>
      </div>

      {/* Player */}
      <div className="mx-auto w-full max-w-[1800px] px-2 sm:px-6 lg:px-10">
        <MegaPlayPlayer
          episode={
            sortedEpisodes.find((e) => e.number === media.episode) ?? {
              id: 0,
              title: null,
              jp_title: null,
              number: media.episode,
              episode_embed_id: "",
              embed_url: {},
              updated_at: null,
            }
          }
          lang={settings.lang}
          title={title}
          episodeTitle={subtitle}
          onProgress={handleProgress}
          onComplete={handleComplete}
        />
      </div>

      {/* Controls */}
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {series && (
            <>
              <button
                data-tv-focus
                disabled={nav.prev == null}
                onClick={() => nav.prev != null && gotoEpisode(nav.prev)}
                className="glass rounded-xl px-5 py-3 font-semibold text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35"
              >
                ◀ Previous episode
              </button>
              <button
                data-tv-focus
                disabled={nav.next == null}
                onClick={() => nav.next != null && gotoEpisode(nav.next)}
                className="rounded-xl bg-accent px-5 py-3 font-bold text-accent-ink hover:bg-[#ffd479] disabled:cursor-not-allowed disabled:opacity-35"
              >
                Next episode ▶
              </button>
              <button
                data-tv-focus
                onClick={() => setDrawer(drawer === "episodes" ? null : "episodes")}
                className="glass rounded-xl px-5 py-3 font-semibold text-white hover:bg-white/20"
              >
                ☰ Episodes
              </button>
            </>
          )}
          <button
            data-tv-focus
            onClick={toggleFullscreen}
            className="glass rounded-xl px-5 py-3 font-semibold text-white hover:bg-white/20"
          >
            ⛶ Fullscreen
          </button>
          <button
            data-tv-focus
            onClick={() => setDrawer(drawer === "settings" ? null : "settings")}
            className="glass rounded-xl px-5 py-3 font-semibold text-white hover:bg-white/20"
          >
            ⚙️ Player settings
          </button>
          {priorProgress && !priorProgress.ended && priorProgress.currentTime > 10 && (
            <span className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-400">
              You stopped at {formatClock(priorProgress.currentTime)} — the embedded player
              starts from the beginning.
            </span>
          )}
        </div>

        {overview && (
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">{overview}</p>
        )}
        <p className="mt-3 text-xs text-zinc-500">
          Tip: press OK on the player for its own controls (quality, speed, subtitles).
          Remote Back closes panels first, then leaves the player.
        </p>
      </div>

      {/* Drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            aria-label="Close panel"
            onClick={() => setDrawer(null)}
            className="absolute inset-0 bg-black/70"
          />
          <aside className="drawer-in relative flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-white/10 bg-ink-2/95 backdrop-blur-xl p-5">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-display text-3xl text-white">
                {drawer === "episodes" ? "Episodes" : "Player settings"}
              </h2>
              <button
                data-tv-focus
                onClick={() => setDrawer(null)}
                className="glass rounded-xl px-4 py-2.5 font-semibold text-white hover:bg-white/20"
              >
                ✕ Close
              </button>
            </div>

            {drawer === "settings" ? (
              <PlayerSettingsPanel settings={settings} onChange={updateSettings} />
            ) : (
              series && (
                <EpisodeList
                  seriesId={series.seriesId}
                  episodes={series.episodes}
                  currentEpisode={series.currentEpisode}
                  onPlay={(ep) => gotoEpisode(ep)}
                />
              )
            )}
          </aside>
        </div>
      )}

      {/* Subtle backdrop art on long pages */}
      {backdropPath && (
        <div className="pointer-events-none mt-10 h-40 w-full overflow-hidden opacity-20">
          <Image
            src={imageUrl(backdropPath, "w1280")!}
            alt=""
            width={1280}
            height={400}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
