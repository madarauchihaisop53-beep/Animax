"use client";

import { useRouter } from "next/navigation";
import type { AnikotoEpisode } from "@/lib/anikoto";
import { EpisodeList } from "@/components/player/EpisodeList";

/** Episode browser on the series details page (Anikoto has a flat episode list). */
export function EpisodesSection({
  seriesId,
  episodes,
  currentEpisode,
}: {
  seriesId: number;
  episodes: AnikotoEpisode[];
  currentEpisode?: number;
}) {
  const router = useRouter();
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-display text-3xl text-white">Episodes</h2>
      <div className="max-w-3xl">
        <EpisodeList
          seriesId={seriesId}
          episodes={episodes}
          currentEpisode={currentEpisode}
          onPlay={(episode) => router.push(`/watch/${seriesId}/${episode}`)}
        />
      </div>
    </section>
  );
}
