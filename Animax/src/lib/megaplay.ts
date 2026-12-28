/**
 * Animax — MegaPlay playback service.
 *
 * Single source of truth for every playback URL in the app.
 * Implements ONLY the endpoints and events documented at:
 *   https://megaplay.buzz/api  (verified 2026-12-13)
 *
 * Endpoint:
 *   /stream/s-2/{episode_embed_id}/{sub|dub}    — embed only (hotlink protection)
 *
 * Player events (postMessage to the parent page):
 *   time            { event:"time", time, duration, percent }
 *   complete        { event:"complete" }
 *   error           { event:"error" }
 *   watching-log    { type:"watching-log", currentTime, duration }
 *
 * Animax never downloads, stores or rehosts video files.
 */

export type PlaybackLang = "sub" | "dub";

export const MEGAPLAY_ORIGIN = "https://megaplay.buzz";
export const MEGAPLAY_HOST = "megaplay.buzz";

/** Build the iframe URL for one episode + language. */
export function megaplayEmbedUrl(episodeEmbedId: string, lang: PlaybackLang): string {
  return `${MEGAPLAY_ORIGIN}/stream/s-2/${encodeURIComponent(episodeEmbedId)}/${lang}`;
}

export type MegaPlayEvent =
  | { kind: "time"; time: number; duration: number; percent: number }
  | { kind: "complete" }
  | { kind: "error" }
  | { kind: "watching-log"; currentTime: number; duration: number };

/**
 * Parse one `message` event from the MegaPlay iframe. Returns null for
 * anything unrecognized. Always verify `event.origin` before calling.
 */
function finiteNonNegative(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function parseMegaPlayMessage(raw: unknown, origin: string): MegaPlayEvent | null {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname;
    if (host !== MEGAPLAY_HOST && host !== `www.${MEGAPLAY_HOST}`) return null;
  } catch {
    return null;
  }

  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;

  // Documented: { type: "watching-log", currentTime, duration }
  if (d.type === "watching-log") {
    return {
      kind: "watching-log",
      currentTime: finiteNonNegative(d.currentTime),
      duration: finiteNonNegative(d.duration),
    };
  }

  switch (d.event) {
    case "time":
      return {
        kind: "time",
        time: finiteNonNegative(d.time),
        duration: finiteNonNegative(d.duration),
        percent: Math.min(100, finiteNonNegative(d.percent)),
      };
    case "complete":
      return { kind: "complete" };
    case "error":
      return { kind: "error" };
    default:
      return null;
  }
}
