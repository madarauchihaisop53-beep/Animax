"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { imageUrl } from "@/lib/images";
import type { TmdbListResult } from "@/lib/tmdb";
import { heroTimeline } from "@/lib/anim/timelines";
import { useAnimeScope } from "@/components/anim";
import { PlayButtons } from "./PlayButtons";

const HERO_TAGLINES = [
  "New episodes weekly",
  "All seasons, one place",
  "Sub & dub",
  "Cinematic experience",
];

function mediaTypeOf(item: TmdbListResult) {
  return (item.media_type as "tv" | "movie") ?? (item.first_air_date ? "tv" : "movie");
}

function titleOf(item: TmdbListResult) {
  return item.title || item.name || "Untitled";
}

function yearOf(item: TmdbListResult) {
  return (item.release_date || item.first_air_date || "").slice(0, 4);
}

function overviewOf(item: TmdbListResult) {
  return item.overview || "Synopsis coming soon.";
}

export function Hero({ item, genres = [] }: { item: TmdbListResult; genres?: string[] }) {
  const mediaType = mediaTypeOf(item);
  const title = titleOf(item);
  const isMovie = mediaType === "movie";
  const tagline = HERO_TAGLINES[Math.abs((item.id ?? 0) + (item.vote_count ?? 0)) % HERO_TAGLINES.length];
  const sectionRef = useRef<HTMLElement | null>(null);

  // Hero choreography: artwork settle + title words + chips + CTAs, staged.
  useAnimeScope(() => {
    const root = sectionRef.current;
    if (!root) return;
    const tl = heroTimeline(root);
    return () => {
      tl.pause();
    };
  }, [item.id]);

  return (
    <section
      ref={sectionRef}
      data-tv-focus
      className="relative isolate overflow-hidden"
      style={{ minHeight: "clamp(560px, 82vh, 860px)" }}
    >
      {/* ambient light */}
      <div className="aurora">
        <div className="aurora-blob drift-a aurora-gold" style={{ width: 560, height: 560, top: "-18%", left: "38%", opacity: 0.32 }} />
        <div className="aurora-blob drift-b aurora-amber" style={{ width: 480, height: 480, top: "30%", left: "58%", opacity: 0.22 }} />
        <div className="aurora-blob drift-c aurora-champagne" style={{ width: 380, height: 380, top: "8%", left: "22%", opacity: 0.12 }} />
        <div className="aurora-blob drift-a aurora-azure" style={{ width: 520, height: 520, top: "-12%", left: "68%", opacity: 0.16 }} />
      </div>

      {/* backdrop */}
      <div className="absolute inset-0 -z-10">
        <Image
          data-hero-art
          src={imageUrl(item.backdrop_path, "original") || "/placeholder-backdrop.svg"}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top opacity-60"
        />
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_15%_50%,rgba(0,0,0,0.92)_18%,rgba(0,0,0,0.55)_52%,transparent_78%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black via-black/85 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 to-transparent" />
      </div>

      <div className="mx-auto flex w-full max-w-[1800px] flex-col justify-end px-4 pb-16 pt-28 sm:px-6 lg:px-10 lg:pb-20 lg:pt-32" style={{ minHeight: "clamp(560px, 82vh, 860px)" }}>
        <div className="max-w-[880px]">
          <div data-hero-chips className="flex flex-wrap items-center gap-2.5">
            <span className="badge-star badge">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.5l2.9 6.2 6.6.9-4.8 4.7 1.2 6.7L12 17.6l-5.9 3.4 1.2-6.7L2.5 9.6l6.6-.9z" />
              </svg>
              {item.vote_average ? item.vote_average.toFixed(1) : "New"}
            </span>
            {yearOf(item) && <span className="badge">{yearOf(item)}</span>}
            <span className="badge">{isMovie ? "ANIME MOVIE" : "TV SERIES"}</span>
            <span className="badge border-line bg-gradient-to-r from-accent/25 to-accent-2/20 text-white">{tagline}</span>
          </div>

          <h1
            aria-label={title}
            className="display-title text-shadow-hero mt-5 max-w-[950px] text-white"
            style={{ fontSize: "clamp(3.2rem, 8.5vw, 7.2rem)" }}
          >
            {title.split(" ").map((w, i) => (
              <span key={`${w}-${i}`}>
                {i > 0 ? " " : null}
                <span data-hero-word aria-hidden className="inline-block will-change-transform">
                  {w}
                </span>
              </span>
            ))}
          </h1>

          <p
            data-hero-sub
            className="mt-5 max-w-[620px] text-base leading-relaxed text-white/75 sm:text-lg line-clamp-3"
          >
            {overviewOf(item)}
          </p>

          <div data-hero-cta className="mt-8 flex flex-wrap items-center gap-3">
            <PlayButtons mediaType={mediaType} id={item.id} title={title} posterPath={item.poster_path ?? null} voteAverage={item.vote_average ?? null} />
            <Link
              href={isMovie ? `/movie/${item.id}` : `/series/${item.id}`}
              className="btn-glass app-button px-6 py-3.5 text-sm font-semibold"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8h.01M11 12h1v5h1" />
              </svg>
              More info
            </Link>
          </div>
        </div>
      </div>

      {/* bottom fade seal */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black to-transparent" />
    </section>
  );
}
