"use client";

import { useRouter } from "next/navigation";
import type { AnikotoEpisode } from "@/lib/anikoto";
import { EpisodeList } from "@/components/player/EpisodeList";

/** Episode browser on the series details page (Anikoto has a flat episode list). */
export function EpisodesSection({
  seriesId,
  episodes,
  currentEpisode,
  title = "Episodes",
  context,
}: {
  seriesId: number;
  episodes: AnikotoEpisode[];
  currentEpisode?: number;
  title?: string;
  /** Extra header context, e.g. "Season 2". */
  context?: string;
}) {
  const router = useRouter();
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-baseline gap-3">
        <h2 className="text-display text-3xl text-white">{title}</h2>
        {context && <span className="text-sm font-semibold text-accent">{context}</span>}
        {episodes.length > 0 && (
          <span className="text-sm font-semibold text-zinc-400">
            {episodes.length} episode{episodes.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <div className="max-w-4xl">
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
