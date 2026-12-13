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

  // Row curation: Top Rated keeps its true ranking (like every streaming
  // home); the derived rows avoid re-showing cards from earlier rows so the
  // page doesn't look copy-pasted. Rows backfill if a filter is thin.
  const seen = new Set<number>();
  const takeRow = (items: AnikotoRow[], n = 18): AnikotoRow[] => {
    const out: AnikotoRow[] = [];
    for (const it of items) {
      if (out.length >= n) break;
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      out.push(it);
    }
    return out;
  };

  const recentRow = takeRow(p1.data);
  const topRated = [...unique].sort((a, b) => scoreOf(b) - scoreOf(a));
  const topRow = topRated.slice(0, 18);
  for (const it of topRow) seen.add(it.id);
  const airing = unique.filter((r) => r.status === "Currently Airing");
  const movieRow = takeRow(unique.filter((r) => (r.terms_by_type?.type ?? []).includes("Movie")));
  const airingRow = takeRow(airing);
  const finished = unique.filter((r) => /^(finished airing|completed)$/i.test(r.status ?? ""));
  const finishedRow = takeRow(finished);
  const exploreRow = takeRow([...p2.data, ...p3.data]);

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
          items={toCardItems(recentRow)}
          seeAllHref="/anime"
        />
        <RowSection
          title="Top Rated"
          items={toCardItems(topRow)}
          seeAllHref="/anime"
        />

        <RowSection
          title="Anime Movies"
          seeAllHref="/movies"
          items={toCardItems(movieRow)}
        />

        <GenreChips genres={collectGenres(unique)} />

        {airing.length > 0 && (
          <RowSection
            title="Currently Airing"
            items={toCardItems(airingRow)}
            seeAllHref="/anime"
          />
        )}
        {finished.length > 0 && (
          <RowSection
            title="Finished Favorites"
            items={toCardItems(finishedRow)}
            seeAllHref="/anime"
          />
        )}
        <RowSection
          title="More to Explore"
          items={toCardItems(exploreRow)}
          seeAllHref="/anime"
        />
      </div>
    </div>
  );
}
