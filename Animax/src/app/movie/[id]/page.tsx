import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getMovieDetails, TmdbError, yearOf } from "@/lib/tmdb";
import { imageUrl } from "@/lib/images";
import { formatRating, formatRuntime } from "@/lib/format";
import { WatchlistButton } from "@/components/content/WatchlistButton";
import { MoviePlayButton } from "@/components/content/PlayButtons";
import { StreamWarmer } from "@/components/player/StreamWarmer";

export const revalidate = 3600;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const movie = await getMovieDetails(id);
    return {
      title: movie.title,
      description: movie.overview || `Watch ${movie.title} on Animax.`,
    };
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    return { title: "Movie" };
  }
}

export default async function MovieDetailsPage({ params }: Props) {
  const { id } = await params;
  let movie;
  try {
    movie = await getMovieDetails(id);
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    throw err;
  }

  const backdrop = imageUrl(movie.backdrop_path, "w1280");
  const poster = imageUrl(movie.poster_path, "w500");
  const score = movie.vote_average ?? 0;
  const genres = movie.genres.map((g) => g.name);

  return (
    <>
    <StreamWarmer movie={movie.title} originalTitle={movie.original_title} year={movie.release_date ? movie.release_date.slice(0, 4) : null} />
    <div className="pb-14">
      <section className="relative">
        <div className="absolute inset-x-0 top-0 h-[44vh] min-h-[300px] overflow-hidden">
          {backdrop && (
            <Image src={backdrop} alt="" fill priority fetchPriority="high" sizes="100vw" className="object-cover object-top" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1800px] flex-col gap-8 px-4 pt-10 pb-2 sm:px-6 lg:flex-row lg:gap-10 lg:px-10">
          <div className="relative mx-auto aspect-[2/3] w-52 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/12 shadow-2xl shadow-black/60 sm:w-64 lg:mx-0 lg:w-72">
            {poster ? (
              <Image
                src={poster}
                alt={movie.title}
                fill
                sizes="(max-width: 639px) 208px, (max-width: 1023px) 256px, 288px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-5xl text-faint">🎞️</div>
            )}
          </div>

          <div className="flex-1">
            <h1 className="cine-shadow text-display text-5xl text-white sm:text-7xl">{movie.title}</h1>
            {movie.original_title && movie.original_title !== movie.title && (
              <p className="mt-2 text-lg italic text-accent">{movie.original_title}</p>
            )}
            {movie.tagline && <p className="mt-2 text-sm text-muted">{movie.tagline}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/90">
              {score > 0 && (
                <span className="glass rounded-full px-3 py-1 text-star">★ {formatRating(score)}</span>
              )}
              {movie.release_date && <span className="glass rounded-full px-3 py-1">{yearOf(movie)}</span>}
              <span className="glass rounded-full px-3 py-1 uppercase">Movie</span>
              {movie.runtime && movie.runtime > 0 && (
                <span className="glass rounded-full px-3 py-1">{formatRuntime(movie.runtime)}</span>
              )}
              {genres.map((g) => (
                <span key={g} className="glass rounded-full px-3 py-1">{g}</span>
              ))}
            </div>

            {movie.overview && (
              <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/90 sm:text-lg">{movie.overview}</p>
            )}

            <div className="mt-7">
              <MoviePlayButton movieId={movie.id} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <WatchlistButton
                item={{
                  id: movie.id,
                  mediaType: "movie",
                  title: movie.title,
                  posterPath: movie.poster_path ?? null,
                  backdropPath: movie.backdrop_path ?? null,
                  voteAverage: score,
                  year: yearOf(movie),
                  genres,
                }}
              />
            </div>

            {movie.release_date && (
              <p className="mt-4 text-xs text-muted">Released {movie.release_date}</p>
            )}
          </div>
        </div>
      </section>
    </div>
    </>
  );
}
