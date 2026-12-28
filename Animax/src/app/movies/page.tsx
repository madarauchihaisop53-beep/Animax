import { getAnimeMovies } from "@/lib/tmdb";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedGrid } from "@/components/content/PaginatedGrid";

interface Props {
  searchParams: Promise<{ sort?: string; genres?: string; year?: string }>;
}

export default async function MoviesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const sortBy = sp.sort === "score" ? "vote_average.desc" : sp.sort === "year" ? "primary_release_date.desc" : "popularity.desc";
  const first = await getAnimeMovies(1, sortBy, { genres: sp.genres, year: sp.year }).catch(() => null);
  const gridKey = `${sortBy}:${sp.genres ?? ""}:${sp.year ?? ""}`;

  return (
    <div className="pb-16">
      <PageHeader
        title="Anime Movies"
        subtitle="Feature films from the anime library — series and specials live under Series."
      />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <PaginatedGrid
          key={gridKey}
          media="movie"
          sortBy={sortBy}
          genres={sp.genres}
          year={sp.year}
          initialItems={first?.results ?? []}
          initialPage={1}
          totalPages={first?.total_pages}
          emptyMessage="No movies match these filters."
        />
      </div>
    </div>
  );
}
