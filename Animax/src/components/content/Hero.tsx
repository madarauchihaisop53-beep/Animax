import Image from "next/image";
import { LinkButton } from "@/components/ui/Button";
import { WatchlistButton } from "./WatchlistButton";
import { imageUrl } from "@/lib/images";
import { titleOf, yearOf, mediaTypeOf, hrefOf } from "@/lib/map";
import { genreNames } from "@/lib/genres";
import { formatRating } from "@/lib/format";
import type { WatchlistItem } from "@/lib/storage";
import type { TmdbListResult } from "@/lib/tmdb";

/**
 * Cinematic hero banner (server component). Play / Info / My List are real
 * links and a working localStorage toggle.
 */
export function Hero({
  item,
  genres = [],
}: {
  item: TmdbListResult;
  genres?: string[];
}) {
  const backdrop = imageUrl(item.backdrop_path, "w1280") ?? imageUrl(item.poster_path, "w780");
  const title = titleOf(item);
  const mt = mediaTypeOf(item) ?? "tv";
  const detailsHref = hrefOf(item);
  const watchHref = mt === "movie" ? `/watch/movie/${item.id}` : `/watch/tv/${item.id}/1/1`;

  const watchlistItem: WatchlistItem = {
    id: item.id,
    mediaType: mt,
    title,
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    voteAverage: item.vote_average ?? 0,
    year: yearOf(item),
    genres,
  };

  const chips: string[] = [];
  const y = yearOf(item);
  if (y) chips.push(y);
  chips.push(mt === "movie" ? "Movie" : "TV");
  const extraGenres = genres.slice(0, 3);

  return (
    <section className="relative h-[68vh] min-h-[430px] w-full overflow-hidden sm:h-[78vh] lg:h-[86vh]">
      {backdrop ? (
        <Image
          src={backdrop}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
      ) : (
        <div className="absolute inset-0 bg-panel" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />

      <div className="relative mx-auto flex h-full w-full max-w-[1800px] flex-col justify-end px-4 pb-14 sm:px-6 lg:px-10 lg:pb-20">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-zinc-200">
          <span className="glass rounded-full px-3 py-1 uppercase tracking-wide text-accent">
            <span aria-hidden>●</span> Featured
          </span>
          {(item.vote_average ?? 0) > 0 && (
            <span className="glass rounded-full px-3 py-1 text-amber-300">
              ★ {formatRating(item.vote_average)}
            </span>
          )}
          {chips.map((c) => (
            <span key={c} className="glass rounded-full px-3 py-1">{c}</span>
          ))}
          {extraGenres.map((g) => (
            <span key={g} className="glass rounded-full px-3 py-1">{g}</span>
          ))}
        </div>

        <h1 className="cine-shadow mt-4 max-w-4xl text-display text-5xl leading-[0.95] text-white sm:text-7xl lg:text-8xl">
          {title}
        </h1>
        {item.overview && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-200 sm:text-lg line-clamp-3">
            {item.overview}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <LinkButton href={watchHref} variant="primary" size="lg">
            <span aria-hidden>▶</span> Play
          </LinkButton>
          <LinkButton href={detailsHref} variant="secondary" size="lg">
            <span aria-hidden>ⓘ</span> More Info
          </LinkButton>
          <WatchlistButton item={watchlistItem} />
        </div>
      </div>
    </section>
  );
}
