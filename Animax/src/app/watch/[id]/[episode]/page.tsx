import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSeries, AnikotoError } from "@/lib/anikoto";
import { titleOf, yearOf, scoreOf } from "@/lib/map";
import { episodeDisplayTitle } from "@/lib/format";
import { parseSeason } from "@/lib/seasons";
import { rowGenres } from "@/lib/genres";
import { WatchDataRegistrar } from "@/components/player/WatchSurface";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string; episode: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, episode } = await params;
  try {
    const { data } = await getSeries(id);
    return { title: `Watch ${titleOf(data.anime)} · Ep ${episode}` };
  } catch (err) {
    if (err instanceof AnikotoError && err.status === 404) notFound();
    return { title: "Watch" };
  }
}

export default async function WatchEpisodePage({ params }: Props) {
  const { id, episode } = await params;
  if (!/^\d+$/.test(id) || !/^\d{1,4}$/.test(episode)) notFound();

  const episodeNum = Number(episode);
  if (episodeNum < 1) notFound();

  let series;
  try {
    series = await getSeries(id);
  } catch (err) {
    if (err instanceof AnikotoError && err.status === 404) notFound();
    throw err;
  }

  const anime = series.data.anime;
  const episodes = series.data.episodes ?? [];
  const ep = episodes.find((e) => e.number === episodeNum) ?? null;
  if (!ep) notFound();
  const title = titleOf(anime);
  const genres = rowGenres(anime.terms_by_type);
  const display = episodeDisplayTitle(ep.title ?? ep.jp_title, episodeNum);
  const season = parseSeason(anime.title, anime.alternative);
  const episodeTag = season.seasonTag ? `${season.seasonTag} E${episodeNum}` : undefined;

  return (
    <WatchDataRegistrar
      episodeTag={episodeTag}
      media={{ id: anime.id, episode: episodeNum }}
      title={title}
      subtitle={display.generic ? undefined : display.title}
      overview={anime.description ?? undefined}
      posterPath={anime.poster ?? null}
      backdropPath={anime.background_image ?? null}
      detailsHref={`/series/${anime.id}`}
      watchlistItem={{
        id: anime.id,
        mediaType: "anime",
        title,
        posterPath: anime.poster ?? null,
        backdropPath: anime.background_image ?? null,
        voteAverage: scoreOf(anime),
        year: yearOf(anime),
        genres,
      }}
      series={{
        seriesId: anime.id,
        episodes,
        currentEpisode: episodeNum,
      }}
    />
  );
}
