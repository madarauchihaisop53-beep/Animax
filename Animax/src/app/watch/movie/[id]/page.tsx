import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMovieDetails, TmdbError, yearOf } from "@/lib/tmdb";
import { resolveMovieStream } from "@/lib/stream-resolver";
import { WatchDataRegistrar } from "@/components/player/WatchSurface";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const movie = await getMovieDetails(id);
    return { title: `${movie.title} — Animax` };
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    return { title: "Watch" };
  }
}

export default async function WatchMoviePage({ params }: Props) {
  const { id } = await params;
  let movie;
  try {
    movie = await getMovieDetails(id);
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    throw err;
  }

  const stream = await resolveMovieStream({
    movieTitle: movie.title,
    originalTitle: movie.original_title,
    year: movie.release_date ? movie.release_date.slice(0, 4) : null,
  }).catch(() => null);

  return (
    <WatchDataRegistrar
      media={{ id: movie.id, mediaType: "movie" }}
      title={movie.title}
      subtitle={movie.tagline || undefined}
      overview={movie.overview || undefined}
      posterPath={movie.poster_path ?? null}
      backdropPath={movie.backdrop_path ?? null}
      detailsHref={`/movie/${movie.id}`}
      watchlistItem={{
        id: movie.id,
        mediaType: "movie",
        title: movie.title,
        posterPath: movie.poster_path ?? null,
        backdropPath: movie.backdrop_path ?? null,
        voteAverage: movie.vote_average ?? 0,
        year: yearOf(movie),
        genres: movie.genres.map((g) => g.name),
      }}
      stream={stream ? { embedId: stream.embedId, sub: stream.langs.sub, dub: stream.langs.dub } : null}
    />
  );
}
