import { Suspense } from "react";
import {
  getAnimeSeries,
  getAnimeMovies,
  discoverTv,
  isAnimeItem,
  type TmdbListResult,
} from "@/lib/tmdb";
import { toCardItems, titleOf, yearOf, mediaTypeOf, hrefOf } from "@/lib/map";
import { GENRES } from "@/lib/genres";
import { Hero } from "@/components/content/Hero";
import { RowSection } from "@/components/content/RowSection";
import { GenreChips } from "@/components/content/GenreChips";
import { RowSkeleton } from "@/components/ui/Spinner";
import {
  ContinueWatchingRow,
  WatchlistRow,
  LibraryHint,
} from "@/components/content/LibraryRows";

export const revalidate = 1800;

export default async function HomePage() {
  const [popular, topRated, movies, thisYear] = await Promise.all([
    getAnimeSeries(1).catch(() => null),
    getAnimeSeries(1, "vote_average.desc", 50).catch(() => null),
    getAnimeMovies(1).catch(() => null),
    discoverTv({
      genres: "16",
      language: "ja",
      sortBy: "popularity.desc",
      year: String(new Date().getFullYear()),
    }).catch(() => null),
  ]);

  const pool: TmdbListResult[] = [
    ...(popular?.results ?? []),
    ...(topRated?.results ?? []),
    ...(thisYear?.results ?? []),
    ...(movies?.results ?? []),
  ].filter(isAnimeItem);

  const featured =
    (popular?.results ?? []).find((r) => r.backdrop_path && r.overview) ??
    (popular?.results ?? [])[0];

  const featuredGenres = featured
    ? (featured.genre_ids ?? [])
        .map((id) => GENRES.find((g) => g.id === id)?.name)
        .filter((n): n is string => !!n)
    : [];

  return (
    <div className="pb-10">
      {featured && <Hero item={featured} genres={featuredGenres} />}

      <LibraryHint />

      <div className="mt-6 space-y-4">
        <Suspense fallback={<RowSkeleton />}>
          <ContinueWatchingRow />
        </Suspense>
        <Suspense fallback={<RowSkeleton />}>
          <WatchlistRow />
        </Suspense>

        <RowSection
          title="Popular Anime"
          items={toCardItems(popular?.results ?? [])}
          seeAllHref="/anime"
        />
        <RowSection
          title="Top Rated"
          items={toCardItems(topRated?.results ?? [])}
          seeAllHref="/anime?sort=score"
        />
        <RowSection
          title="Anime Movies"
          items={toCardItems(movies?.results ?? [])}
          seeAllHref="/movies"
        />
        <GenreChips genres={GENRES.filter((g) => pool.some((r) => (r.genre_ids ?? []).includes(g.id)))} />
        {thisYear && thisYear.results.length > 0 && (
          <RowSection
            title={`New in ${new Date().getFullYear()}`}
            items={toCardItems(thisYear.results)}
            seeAllHref="/anime"
          />
        )}
        <RowSection
          title="More to Explore"
          items={toCardItems(topRated?.results?.slice(5).concat(popular?.results?.slice(10) ?? []) ?? [])}
          seeAllHref="/anime"
        />
      </div>
    </div>
  );
}
