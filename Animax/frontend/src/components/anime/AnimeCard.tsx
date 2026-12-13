import { Link } from 'react-router-dom';

export interface AnimeCardData {
  id?: number | string;
  slug?: string;
  title: string;
  poster?: string | null;
  posterUrl?: string | null;
  year?: number | null;
  score?: string | null;
  episodes?: string | number | null;
  is_sub?: number;
  is_dub?: number;
}

/** Shared poster card: artwork-forward, minimal chrome, consistent everywhere. */
export function AnimeCard({ anime, wide = false }: { anime: AnimeCardData; wide?: boolean }) {
  const poster = anime.poster || anime.posterUrl || null;
  const slug = anime.slug || String(anime.id ?? '');
  const initial = (anime.title || '?').trim().charAt(0).toUpperCase();

  // Discovery items without a catalogue slug deep-link into a search for the
  // title — every card must lead somewhere functional.
  const href = slug ? `/anime/${slug}` : `/search?q=${encodeURIComponent(anime.title || '')}`;

  return (
    <Link to={href} className={`poster-card group ${wide ? 'w-full' : 'w-36 sm:w-44 shrink-0'}`}>
      <div className="aspect-[2/3] w-full overflow-hidden">
        {poster ? (
          <img src={poster} alt={anime.title} loading="lazy" />
        ) : (
          <div className="poster-fallback">{initial}</div>
        )}
      </div>

      {/* Rating chip */}
      {anime.score && Number(anime.score) > 0 && (
        <span className="absolute top-2 right-2 chip chip-accent !px-2 !py-1 backdrop-blur-md">
          ★ {Number(anime.score).toFixed(1)}
        </span>
      )}

      {/* Info overlay */}
      <div className="absolute inset-x-0 bottom-0 p-2.5 pt-8 bg-gradient-to-t from-midnight via-midnight/85 to-transparent">
        <h3 className="font-display text-[0.82rem] font-semibold text-text-primary line-clamp-2 leading-snug">{anime.title}</h3>
        <div className="mt-1 flex items-center gap-1.5 text-[0.68rem] text-text-secondary">
          {anime.year ? <span>{anime.year}</span> : null}
          {anime.year && anime.episodes ? <span>·</span> : null}
          {anime.episodes ? <span>{anime.episodes} eps</span> : null}
          {anime.is_sub ? <span className="chip chip-success !px-1.5 !py-0 !text-[0.6rem] ml-auto">SUB</span> : null}
          {anime.is_dub ? <span className="chip chip-accent !px-1.5 !py-0 !text-[0.6rem]">DUB</span> : null}
        </div>
      </div>
    </Link>
  );
}
