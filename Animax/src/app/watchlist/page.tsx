"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { MediaGrid } from "@/components/content/MediaGrid";
import { useWatchlist } from "@/hooks/useLibrary";

export default function WatchlistPage() {
  const items = useWatchlist();
  return (
    <div className="pb-16">
      <PageHeader title="My List" subtitle="Saved on this device — no account needed." />
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        {items.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-muted">
            Your list is empty. Add shows and movies with the + My List button.
          </div>
        ) : (
          <MediaGrid items={items.map((w) => ({
            id: w.id,
            mediaType: w.mediaType,
            title: w.title,
            posterPath: w.posterPath,
            voteAverage: w.voteAverage ?? 0,
            year: w.year ?? "",
            href: w.mediaType === "movie" ? `/movie/${w.id}` : `/series/${w.id}`,
          }))} />
        )}
      </div>
    </div>
  );
}
