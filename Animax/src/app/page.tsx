import { Suspense } from "react";
import { getRecentAnime, type AnikotoRow } from "@/lib/anikoto";
import { toCardItems, scoreOf } from "@/lib/map";
import { collectGenres, rowGenres } from "@/lib/genres";
import { Hero } from "@/components/content/Hero";
import { RowSection } from "@/components/content/RowSection";
import { GenreChips } from "@/components/content/GenreChips";
import { RowSkeleton } from "@/components/ui/Spinner";
import {
  ContinueWatchingRow,
  WatchlistRow,
  LibraryHint,
} from "@/components/content/LibraryRows";

export const revalidate = 600;

export default async function HomePage() {
  const [p1, p2, p3] = await Promise.all([
    getRecentAnime(1, 24),
    getRecentAnime(2, 24),
    getRecentAnime(3, 24),
  ]);

  const pool = [...p1.data, ...p2.data, ...p3.data];
  const byId = new Map<number, AnikotoRow>();
  for (const r of pool) byId.set(r.id, r);
  const unique = [...byId.values()];

  const featured =
    unique.find(
      (r) => r.background_image && r.description && scoreOf(r) > 7,
    ) ??
    unique.find((r) => r.background_image) ??
    unique[0];

  const featuredGenres = featured ? rowGenres(featured.terms_by_type) : [];

  const topRated = [...unique].sort((a, b) => scoreOf(b) - scoreOf(a));
  const airing = unique.filter((r) => r.status === "Currently Airing");
  const finished = unique.filter((r) => r.status === "Finished Airing");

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
          title="Recently Updated"
          items={toCardItems(p1.data.slice(0, 18))}
          seeAllHref="/anime"
        />
        <RowSection
          title="Top Rated"
          items={toCardItems(topRated.slice(0, 18))}
          seeAllHref="/anime"
        />

        <GenreChips genres={collectGenres(unique)} />

        {airing.length > 0 && (
          <RowSection
            title="Currently Airing"
            items={toCardItems(airing.slice(0, 18))}
            seeAllHref="/anime"
          />
        )}
        {finished.length > 0 && (
          <RowSection
            title="Finished Favorites"
            items={toCardItems(finished.slice(0, 18))}
            seeAllHref="/anime"
          />
        )}
        <RowSection
          title="More to Explore"
          items={toCardItems(p2.data.slice(0, 18))}
          seeAllHref="/anime"
        />
      </div>
    </div>
  );
}
