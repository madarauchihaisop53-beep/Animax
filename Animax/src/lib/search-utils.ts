/** Shared search helpers (client-safe). */

export { toCardItems, mediaTypeOf, type CardItem } from "./map";

/** Anime-only result filter: TMDB Animation genre. */
export function isAnimeResult(r: { genre_ids?: number[] }): boolean {
  return (r.genre_ids ?? []).includes(16);
}
