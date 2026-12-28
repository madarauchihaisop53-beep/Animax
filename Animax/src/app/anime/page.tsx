import { getAnimeSeries } from "@/lib/tmdb";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedGrid } from "@/components/content/PaginatedGrid";

interface Props {
  searchParams: Promise<{ sort?: string; genres?: string; year?: string }>;
}

export default async function AnimePage({ searchParams }: Props) {
  const sp = await searchParams;
  const sortBy = sp.sort === "score" ? "vote_average.desc" : sp.sort === "year" ? "first_air_date.desc" : "popularity.desc";
  const first = await getAnimeSeries(1, sortBy, undefined, { genres: sp.genres, year: sp.year }).catch(() => null);
  const gridKey = `${sortBy}:${sp.genres ?? ""}:${sp.year ?? ""}`;

  return (
    <div className="pb-16">
      <PageHeader title="Anime Series" subtitle="Every series in the library — browse, filter, and pick up where you left off." />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <PaginatedGrid
          key={gridKey}
          media="tv"
          sortBy={sortBy}
          genres={sp.genres}
          year={sp.year}
          initialItems={first?.results ?? []}
          initialPage={1}
          totalPages={first?.total_pages}
          emptyMessage="No series match these filters."
        />
      </div>
    </div>
  );
}
