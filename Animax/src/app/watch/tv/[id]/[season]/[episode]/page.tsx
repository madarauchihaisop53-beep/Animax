import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTvDetails, getTvSeason, TmdbError, yearOf } from "@/lib/tmdb";
import { resolveTvEpisode } from "@/lib/stream-resolver";
import { episodeLabel } from "@/lib/format";
import { WatchDataRegistrar } from "@/components/player/WatchSurface";
import { StreamWarmer } from "@/components/player/StreamWarmer";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string; season: string; episode: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, season, episode } = await params;
  try {
    const show = await getTvDetails(id);
    return { title: `${show.name} · ${episodeLabel(Number(season), Number(episode))}` };
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    return { title: "Watch" };
  }
}

export default async function WatchTvEpisodePage({ params }: Props) {
  const { id, season: seasonStr, episode: episodeStr } = await params;
  const seasonNumber = Number(seasonStr);
  const episodeNumber = Number(episodeStr);
  if (
    !Number.isInteger(seasonNumber) ||
    seasonNumber < 0 ||
    !Number.isInteger(episodeNumber) ||
    episodeNumber < 1
  ) {
    notFound();
  }

  let show;
  try {
    show = await getTvDetails(id);
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    throw err;
  }

  const [seasonData, stream] = await Promise.all([
    getTvSeason(show.id, seasonNumber).catch(() => null),
    resolveTvEpisode({
      showTitle: show.name,
      originalTitle: show.original_name,
      showYear: show.first_air_date ? show.first_air_date.slice(0, 4) : null,
      seasonNumber,
      episodeNumber,
    }).catch(() => null),
  ]);
  const ep = seasonData?.episodes.find((e) => e.episode_number === episodeNumber) ?? null;

  const nextEp = seasonData?.episodes.find((e) => e.episode_number === episodeNumber + 1) ?? null;

  return (
    <>
      {/* Pre-resolve the next episode's stream while this one plays. */}
      {nextEp && (
        <StreamWarmer
          tv={show.id}
          season={seasonNumber}
          episode={nextEp.episode_number}
          title={show.name}
          originalTitle={show.original_name}
          year={show.first_air_date ? show.first_air_date.slice(0, 4) : null}
        />
      )}
      <WatchDataRegistrar
      media={{ id: show.id, mediaType: "tv", season: seasonNumber, episode: episodeNumber }}
      title={show.name}
      subtitle={ep?.name || episodeLabel(seasonNumber, episodeNumber)}
      overview={ep?.overview || show.overview || undefined}
      posterPath={show.poster_path ?? null}
      backdropPath={show.backdrop_path ?? null}
      detailsHref={`/series/${show.id}`}
      watchlistItem={{
        id: show.id,
        mediaType: "tv",
        title: show.name,
        posterPath: show.poster_path ?? null,
        backdropPath: show.backdrop_path ?? null,
        voteAverage: show.vote_average ?? 0,
        year: yearOf(show),
        genres: show.genres.map((g) => g.name),
      }}
      seasons={show.seasons}
      seasonData={seasonData}
      stream={stream ? { embedId: stream.embedId, sub: stream.langs.sub, dub: stream.langs.dub } : null}
    />
    </>
  );
}
