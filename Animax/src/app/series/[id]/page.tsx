import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTvDetails, getTvSeason, TmdbError, yearOf, type TmdbSeasonSummary } from "@/lib/tmdb";
import { imageUrl } from "@/lib/images";
import { formatRating, formatRuntime } from "@/lib/format";
import { WatchlistButton } from "@/components/content/WatchlistButton";
import { SeriesPlayButtons } from "@/components/content/PlayButtons";
import { SeasonsSection } from "@/components/content/SeasonsSection";
import { StreamWarmer } from "@/components/player/StreamWarmer";

export const revalidate = 3600;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const show = await getTvDetails(id);
    return {
      title: show.name,
      description: show.overview || `Watch ${show.name} on Animax.`,
    };
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    return { title: "Series" };
  }
}

function firstPlayableSeason(seasons: TmdbSeasonSummary[]): number {
  const playable = seasons
    .filter((s) => s.episode_count > 0 && s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);
  return playable[0]?.season_number ?? 1;
}

export default async function SeriesDetailsPage({ params }: Props) {
  const { id } = await params;
  let show;
  try {
    show = await getTvDetails(id);
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) notFound();
    throw err;
  }

  const defaultSeason = firstPlayableSeason(show.seasons);
  const seasonData = await getTvSeason(show.id, defaultSeason).catch(() => null);

  const backdrop = imageUrl(show.backdrop_path, "w1280");
  const poster = imageUrl(show.poster_path, "w500");
  const score = show.vote_average ?? 0;
  const genres = show.genres.map((g) => g.name);
  const runtime = show.episode_run_time?.[0] ?? null;

  return (
    <>
    <StreamWarmer tv={show.id} season={defaultSeason} episode={1} title={show.name} originalTitle={show.original_name} year={show.first_air_date ? show.first_air_date.slice(0, 4) : null} />
    <div className="pb-14">
      <section className="relative">
        {/* Backdrop band behind the hero — fixed height so short content never
            leaves a stretched black gap */}
        <div className="absolute inset-x-0 top-0 h-[44vh] min-h-[300px] overflow-hidden">
          {backdrop && (
            <Image src={backdrop} alt="" fill priority fetchPriority="high" sizes="100vw" className="object-cover object-top" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1800px] flex-col gap-8 px-4 pt-10 pb-2 sm:px-6 lg:flex-row lg:gap-10 lg:px-10">
          <div className="relative mx-auto aspect-[2/3] w-52 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/12 shadow-2xl shadow-black/60 sm:w-64 lg:mx-0 lg:w-72">
            {poster ? (
              <Image
                src={poster}
                alt={show.name}
                fill
                sizes="(max-width: 639px) 208px, (max-width: 1023px) 256px, 288px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-5xl text-faint">🎞️</div>
            )}
          </div>

          <div className="flex-1">
            <h1 className="cine-shadow text-display text-5xl text-white sm:text-7xl">{show.name}</h1>
            {show.original_name && show.original_name !== show.name && (
              <p className="mt-2 text-lg italic text-accent">{show.original_name}</p>
            )}
            {show.tagline && <p className="mt-2 text-sm text-muted">{show.tagline}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/90">
              {score > 0 && (
                <span className="glass rounded-full px-3 py-1 text-star">★ {formatRating(score)}</span>
              )}
              {show.first_air_date && (
                <span className="glass rounded-full px-3 py-1">
                  {yearOf(show)}
                  {show.last_air_date && show.status !== "Returning Series"
                    ? `–${show.last_air_date.slice(0, 4)}`
                    : ""}
                </span>
              )}
              <span className="glass rounded-full px-3 py-1 uppercase">TV</span>
              {show.number_of_seasons > 0 && (
                <span className="glass rounded-full px-3 py-1">
                  {show.number_of_seasons} season{show.number_of_seasons === 1 ? "" : "s"} ·{" "}
                  {show.number_of_episodes} episodes
                </span>
              )}
              {show.status && <span className="glass rounded-full px-3 py-1">{show.status}</span>}
              {genres.map((g) => (
                <span key={g} className="glass rounded-full px-3 py-1">{g}</span>
              ))}
            </div>

            {show.overview && (
              <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/90 sm:text-lg">{show.overview}</p>
            )}

            <div className="mt-7">
              <SeriesPlayButtons tvId={show.id} startSeason={defaultSeason} startEpisode={1} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <WatchlistButton
                item={{
                  id: show.id,
                  mediaType: "tv",
                  title: show.name,
                  posterPath: show.poster_path ?? null,
                  backdropPath: show.backdrop_path ?? null,
                  voteAverage: score,
                  year: yearOf(show),
                  genres,
                }}
              />
            </div>

            <p className="mt-4 text-xs text-muted">
              {show.first_air_date && <>First aired {show.first_air_date}</>}
              {show.networks.length > 0 && <> · {show.networks.map((n) => n.name).join(", ")}</>}
              {runtime && <> · ~{formatRuntime(runtime)}/ep</>}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <SeasonsSection
          tvId={show.id}
          seasons={show.seasons}
          currentSeason={defaultSeason}
          currentEpisode={undefined}
          seasonData={seasonData}
        />
      </div>
    </div>
    </>
  );
}
