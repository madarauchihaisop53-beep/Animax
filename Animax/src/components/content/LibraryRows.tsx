"use client";

import { Reveal } from "@/components/anim";

/** Compact home-page rows for the local library. */

import Image from "next/image";
import Link from "next/link";
import { useContinueWatching, useWatchlist } from "@/hooks/useLibrary";
import { imageUrl } from "@/lib/images";
import { PosterCard } from "./PosterCard";
import { watchHref } from "./ProgressViews";

export function LibraryHint() {
  return (
    <div className="mx-auto mt-6 w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
      <p className="glass rounded-2xl px-5 py-4 text-sm text-muted">
        <strong className="text-white">Tip for TV remote:</strong> use <strong className="text-white">← ↑ → ↓</strong> to
        move, <strong className="text-white">OK</strong> to select, <strong className="text-white">Back</strong> to
        return. Your <Link href="/watchlist" className="text-accent underline">My List</Link> and progress live on
        this device — no account needed.
      </p>
    </div>
  );
}

export function ContinueWatchingRow() {
  const entries = useContinueWatching().slice(0, 12);
  if (entries.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-display text-2xl text-white">Continue Watching</h2>
        <Link href="/continue-watching" data-tv-focus className="text-sm font-semibold text-accent hover:underline">
          See all →
        </Link>
      </div>
      <Reveal as="div" className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {entries.map((e) => {
          const art = imageUrl(e.backdropPath, "w780") ?? imageUrl(e.posterPath, "w342");
          return (
            <Link
              key={`${e.mediaType}:${e.id}:${e.season ?? 0}:${e.episode ?? 0}`}
              href={watchHref(e)}
              data-tv-focus
              className="w-[240px] shrink-0 sm:w-[280px]"
            >
              <div className="glass overflow-hidden rounded-2xl">
                <div className="relative aspect-video bg-black/40">
                  {art ? (
                    <Image
                      src={art}
                      alt=""
                      fill
                      sizes="280px"
                      loading="lazy"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-3xl">🎞️</div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
                    <div className="progress-bar h-full" style={{ width: `${Math.min(100, e.percent)}%` }} />
                  </div>
                </div>
              <div className="p-3">
                <p className="truncate text-sm font-semibold text-white">{e.title}</p>
                <p className="truncate text-xs text-muted">
                  {e.mediaType === "tv" && e.episode != null ? `S${e.season ?? 1} E${e.episode}` : "Movie"} · {Math.round(e.percent)}%
                </p>
              </div>
            </div>
          </Link>
          );
        })}
      </Reveal>
    </section>
  );
}

export function WatchlistRow() {
  const items = useWatchlist().slice(0, 12);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-display text-2xl text-white">My List</h2>
        <Link href="/watchlist" data-tv-focus className="text-sm font-semibold text-accent hover:underline">
          See all →
        </Link>
      </div>
      <Reveal as="div" className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {items.map((w) => (
          <div key={`${w.mediaType}:${w.id}`} className="w-[150px] shrink-0 sm:w-[170px]">
            <PosterCard
              item={{
                id: w.id,
                mediaType: w.mediaType,
                title: w.title,
                posterPath: w.posterPath,
                voteAverage: w.voteAverage ?? 0,
                year: w.year ?? "",
                href: w.mediaType === "movie" ? `/movie/${w.id}` : `/series/${w.id}`,
              }}
            />
          </div>
        ))}
      </Reveal>
    </section>
  );
}
