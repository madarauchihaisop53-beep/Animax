import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getSeries, AnikotoError, type AnikotoRow } from "@/lib/anikoto";
import { imageUrl } from "@/lib/images";
import { scoreOf, titleOf, yearOf } from "@/lib/map";
import { rowGenres } from "@/lib/genres";
import { formatRating, cleanAired } from "@/lib/format";
import { WatchlistButton } from "@/components/content/WatchlistButton";
import { SeriesPlayButtons } from "@/components/content/PlayButtons";
import { EpisodesSection } from "@/components/content/SeasonsSection";
import { FranchisePanel } from "@/components/content/FranchisePanel";
import { parseSeason } from "@/lib/seasons";

export const revalidate = 600;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const { data } = await getSeries(id);
    return {
      title: titleOf(data.anime),
      description: data.anime.description || `Watch ${titleOf(data.anime)} on Animax.`,
    };
  } catch (err) {
    if (err instanceof AnikotoError && err.status === 404) notFound();
    return { title: "Series" };
  }
}

export default async function SeriesDetailsPage({ params }: Props) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  let series;
  try {
    series = await getSeries(id);
  } catch (err) {
    if (err instanceof AnikotoError && err.status === 404) notFound();
    throw err;
  }

  const anime: AnikotoRow = series.data.anime;
  const episodes = series.data.episodes ?? [];

  const backdrop = imageUrl(anime.background_image, "w1280");
  const poster = imageUrl(anime.poster, "w500");
  const title = titleOf(anime);
  const score = scoreOf(anime);
  const genres = rowGenres(anime.terms_by_type);
  const studios = anime.terms_by_type?.studios ?? [];
  const totalEpisodes = episodes.length || Number(anime.episodes) || 0;
  const season = parseSeason(anime.title, anime.alternative);
  const isMovie = (anime.terms_by_type?.type ?? []).includes("Movie");
  const singleMovie = isMovie && episodes.length <= 1;
  const airedClean = cleanAired(anime.aired);
  const seasonCap =
    anime.season && !/unknown/i.test(anime.season)
      ? anime.season.charAt(0).toUpperCase() + anime.season.slice(1).toLowerCase()
      : "";
  const seasonYear = [seasonCap, yearOf(anime)].filter(Boolean).join(" ") || "TBA";
  const statusLabel =
    anime.status === "Currently Airing"
      ? "Airing"
      : /^(finished airing|completed|finished)$/i.test(anime.status ?? "")
        ? "Completed"
        : anime.status || "";

  return (
    <div className="pb-14">
      <section className="relative">
        {/* Backdrop band behind the hero — fixed height so short content never
            leaves a stretched black gap */}
        <div className="absolute inset-x-0 top-0 h-[44vh] min-h-[300px] overflow-hidden">
          {backdrop && (
            <Image src={backdrop} alt="" fill priority sizes="100vw" className="object-cover object-top" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1800px] flex-col gap-8 px-4 pt-10 pb-2 sm:px-6 lg:flex-row lg:gap-10 lg:px-10">
          <div className="relative mx-auto aspect-[2/3] w-52 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/12 shadow-2xl shadow-black/60 sm:w-64 lg:mx-0 lg:w-72">
            {poster ? (
              <Image src={poster} alt={title} fill priority sizes="288px" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-5xl text-zinc-600">🎞️</div>
            )}
          </div>

          <div className="flex-1">
            <h1 className="cine-shadow text-display text-5xl text-white sm:text-7xl">{title}</h1>
            {(anime.alternative || anime.native) && (
              <p className="mt-2 text-lg italic text-accent">
                {[anime.alternative, anime.native]
                  .filter(Boolean)
                  .filter((v) => v!.toLowerCase() !== title.toLowerCase())
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .join(" · ") || null}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-200">
              {score > 0 && (
                <span className="glass rounded-full px-3 py-1 text-amber-300">
                  ★ {formatRating(score)}
                </span>
              )}
              {seasonYear && <span className="glass rounded-full px-3 py-1">{seasonYear}</span>}
              {season.seasonLabel && (
                <span className="glass rounded-full px-3 py-1 text-amber-200">{season.seasonLabel}</span>
              )}
              {isMovie && <span className="glass rounded-full px-3 py-1 uppercase">Movie</span>}
              {totalEpisodes > 0 && (
                <span className="glass rounded-full px-3 py-1">
                  {totalEpisodes} episode{totalEpisodes === 1 ? "" : "s"}
                </span>
              )}
              {statusLabel && <span className="glass rounded-full px-3 py-1">{statusLabel}</span>}
              {anime.rating && anime.rating !== "G" ? (
                <span className="glass rounded-full px-3 py-1">{anime.rating}</span>
              ) : null}
              {genres.map((g) => (
                <span key={g} className="glass rounded-full px-3 py-1">{g}</span>
              ))}
            </div>

            {anime.description && (
              <p className="mt-5 max-w-3xl text-base leading-relaxed text-zinc-200 sm:text-lg">
                {anime.description}
              </p>
            )}

            <div className="mt-7">
              <SeriesPlayButtons
                seriesId={anime.id}
                startEpisode={episodes[0]?.number ?? 1}
                seasonTag={season.seasonTag}
                kind={singleMovie ? "movie" : "series"}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <WatchlistButton
                item={{
                  id: anime.id,
                  mediaType: "anime",
                  title,
                  posterPath: anime.poster ?? null,
                  backdropPath: anime.background_image ?? null,
                  voteAverage: score,
                  year: yearOf(anime),
                  genres,
                }}
              />
            </div>

            {(airedClean || studios.length > 0 || anime.duration) && (
              <p className="mt-4 text-xs text-zinc-500">
                {airedClean && <>Aired {airedClean}</>}
                {studios.length > 0 && (
                  <>
                    {airedClean ? " · " : ""}
                    {studios.join(", ")}
                  </>
                )}
                {anime.duration && (
                  <>
                    {" · "}
                    {/\d+\s*(min|hr|sec)/i.test(anime.duration) ? anime.duration : `~${anime.duration} min/ep`}
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10">
        <FranchisePanel seriesId={anime.id} baseKey={season.baseKey} baseTitle={season.baseTitle} />
        {!singleMovie && episodes.length > 0 ? (
          <EpisodesSection
            seriesId={anime.id}
            episodes={episodes}
            title={isMovie ? "Parts" : "Episodes"}
            context={season.seasonLabel ?? undefined}
          />
        ) : !singleMovie ? (
          <p className="mt-10 text-zinc-400">No episodes listed for this series yet.</p>
        ) : null}
      </div>
    </div>
  );
}
