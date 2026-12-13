import Image from "next/image";
import { LinkButton } from "@/components/ui/Button";
import { WatchlistButton } from "./WatchlistButton";
import { imageUrl } from "@/lib/images";
import { titleOf, yearOf, scoreOf } from "@/lib/map";
import { formatRating } from "@/lib/format";
import type { WatchlistItem } from "@/lib/storage";
import type { AnikotoRow } from "@/lib/anikoto";

/**
 * Cinematic hero banner (server component). Play / Info / My List are real links
 * and a working localStorage toggle.
 */
export function Hero({
  item,
  genres = [],
}: {
  item: AnikotoRow;
  genres?: string[];
}) {
  const backdrop =
    imageUrl(item.background_image, "w1280") ?? imageUrl(item.poster, "w780");
  const title = titleOf(item);
  const score = scoreOf(item);
  const watchHref = `/watch/${item.id}/1`;
  const detailsHref = `/series/${item.id}`;

  const watchlistItem: WatchlistItem = {
    id: item.id,
    mediaType: "anime",
    title,
    posterPath: item.poster ?? null,
    backdropPath: item.background_image ?? null,
    voteAverage: score,
    year: yearOf(item),
    genres,
  };

  return (
    <section className="relative h-[68vh] min-h-[430px] w-full overflow-hidden sm:h-[78vh] lg:h-[86vh]">
      {backdrop && (
        <Image
          src={backdrop}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/92 via-ink/35 to-transparent" />

      <div className="hero-fade-in relative flex h-full max-w-[1800px] flex-col justify-end px-4 pb-12 sm:px-6 sm:pb-16 lg:px-10 lg:pb-20">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-200">
          <span className="eyebrow flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden /> Featured
          </span>
          {score > 0 && (
            <span className="glass rounded-full px-3 py-1 text-amber-300">
              ★ {formatRating(score)}
            </span>
          )}
          {yearOf(item) && <span className="glass rounded-full px-3 py-1">{yearOf(item)}</span>}
          {(item.status || "Anime") && (
            <span className="glass rounded-full px-3 py-1 uppercase">
              {item.status === "Currently Airing"
                ? "Airing"
                : /^(finished airing|completed)$/i.test(item.status ?? "")
                  ? "Completed"
                  : item.status || "Anime"}
            </span>
          )}
          {genres.slice(0, 3).map((g) => (
            <span key={g} className="glass rounded-full px-3 py-1 text-zinc-200">
              {g}
            </span>
          ))}
        </div>

        <h1 className="cine-shadow text-display max-w-4xl text-5xl text-white sm:text-7xl lg:text-8xl">
          {title}
        </h1>

        {item.description && (
          <p className="cine-shadow mt-4 max-w-2xl text-base leading-relaxed text-zinc-200 line-clamp-1-2 sm:text-lg">
            {item.description}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <LinkButton href={watchHref} size="lg" className="min-w-[160px]">
            <span aria-hidden>▶</span> Play
          </LinkButton>
          <LinkButton href={detailsHref} variant="secondary" size="lg">
            ⓘ More Info
          </LinkButton>
          <WatchlistButton item={watchlistItem} size="lg" />
        </div>
      </div>
    </section>
  );
}
