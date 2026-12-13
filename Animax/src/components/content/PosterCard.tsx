import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/images";
import type { CardItem } from "@/lib/map";

export type PosterCardItem = CardItem;

export function PosterCard({
  item,
  aspect = "2/3",
  priority = false,
}: {
  item: CardItem;
  aspect?: string;
  priority?: boolean;
}) {
  const isMovie = item.mediaType === "movie";
  return (
    <Link
      href={item.href}
      className="glow-border group block min-w-0 rounded-2xl"
      aria-label={`Open ${item.title}`}
      data-tv-focus
    >
      <div className="poster-frame" style={{ aspectRatio: aspect }}>
        <Image
          src={imageUrl(item.posterPath, "w500") || "/placeholder-poster.svg"}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 42vw, (max-width: 1024px) 27vw, 17vw"
          className="object-cover"
          priority={priority}
        />
        {item.voteAverage ? (
          <div className="rating-pill">
            ★ {item.voteAverage.toFixed(1)}
          </div>
        ) : null}
        <div className="poster-play">
          <div className="poster-play-glyph">
            <svg className="ml-0.5 h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </div>
        </div>
      </div>
      <div className="px-0.5 pt-3">
        <p className="truncate text-[13.5px] font-semibold leading-tight text-white/90 transition-colors group-hover:text-white">
          {item.title}
        </p>
        <p className="mt-1 flex items-center gap-1.5 truncate text-[11.5px] font-medium uppercase tracking-wider text-faint">
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${isMovie ? "bg-accent-2/15 text-accent-2" : "bg-accent/15 text-accent"}`}>
            {isMovie ? "MOVIE" : "TV"}
          </span>
          {item.year || "—"}
        </p>
      </div>
    </Link>
  );
}
