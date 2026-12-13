/**
 * Anikoto artwork helpers — safe for client and server code.
 * Anikoto serves absolute URLs (posters on cdn.anipixcdn.co, banners via
 * AniList CDN), so "sizes" only feed Next/Image width hints.
 */

export type ImageSize =
  | "w92"
  | "w154"
  | "w185"
  | "w300"
  | "w342"
  | "w500"
  | "w780"
  | "w1280"
  | "original";

/** Returns the artwork URL unchanged; null/empty → null. */
export function imageUrl(path: string | null | undefined, _size?: ImageSize): string | null {
  return path && path.trim() !== "" ? path : null;
}
