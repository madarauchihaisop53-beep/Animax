"use client";

import { Reveal } from "@/components/anim";

/** Continue-watching / recently-watched cards and full pages. */

import Link from "next/link";
import Image from "next/image";
import { useContinueWatching, useRecentlyWatched } from "@/hooks/useLibrary";
import type { ProgressEntry } from "@/lib/storage";
import { imageUrl } from "@/lib/images";
import { episodeLabel, formatClock } from "@/lib/format";

export function watchHref(e: { id: number; mediaType: "tv" | "movie"; season?: number; episode?: number }): string {
  if (e.mediaType === "movie" || e.episode == null) return `/watch/movie/${e.id}`;
  return `/watch/tv/${e.id}/${e.season ?? 1}/${e.episode}`;
}

function ProgressCard({ entry }: { entry: ProgressEntry }) {
  const art = imageUrl(entry.backdropPath, "w780") ?? imageUrl(entry.posterPath, "w342");
  const label =
    entry.mediaType === "tv" && entry.episode != null
      ? episodeLabel(entry.season ?? 1, entry.episode)
      : "Movie";
  return (
    <Link href={watchHref(entry)} data-tv-focus className="block">
      <div className="glass overflow-hidden rounded-2xl transition-colors hover:bg-white/10">
        <div className="relative aspect-video w-full overflow-hidden bg-black/40">
          {art ? (
            <Image src={art} alt="" fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw" loading="lazy" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-3xl">🎞️</div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
            <div className="progress-bar h-full" style={{ width: `${Math.min(100, entry.percent)}%` }} />
          </div>
        </div>
        <div className="p-3">
          <p className="truncate text-sm font-semibold text-white">{entry.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {label}
            {entry.episodeTitle ? ` · ${entry.episodeTitle}` : ""} · {formatClock(entry.currentTime)} in
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-[#1a1206]">
              {entry.ended ? "Watch again" : "Play"}
            </span>
            <span className="text-xs text-muted">{Math.round(entry.percent)}% watched</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ContinueWatchingView() {
  const entries = useContinueWatching();
  return (
    <section className="mt-8">
      {entries.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-muted">
          Nothing in progress yet — start watching something and it will show up here.
        </div>
      ) : (
        <Reveal as="div" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map((e) => (
            <ProgressCard key={`${e.mediaType}:${e.id}:${e.season ?? 0}:${e.episode ?? 0}`} entry={e} />
          ))}
        </Reveal>
      )}
    </section>
  );
}

export function RecentlyWatchedView() {
  const entries = useRecentlyWatched();
  return (
    <section className="mt-8">
      {entries.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center text-muted">
          Your watch history is empty. Anything you play shows up here.
        </div>
      ) : (
        <Reveal as="div" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map((e) => (
            <ProgressCard key={`${e.mediaType}:${e.id}:${e.season ?? 0}:${e.episode ?? 0}:${e.updatedAt}`} entry={e} />
          ))}
        </Reveal>
      )}
    </section>
  );
}
