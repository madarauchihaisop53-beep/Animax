"use client";

/**
 * THE animation engine — Anime.js v5 is the only animation engine on Animax.
 * Every animation in the app must be created through this module so the
 * dependency stays singular and auditable.
 *
 * Documented CSS exceptions (not "engines", just zero-JS substrate):
 *   - `spin` (spinner) and the aurora `drift` ambient loops stay CSS keyframes
 *     because compositor-driven infinite loops are cheaper than any JS loop on
 *     mid-range Android.
 */
export {
  animate,
  createTimeline,
  createScope,
  createAnimatable,
  stagger,
  set,
  remove,
  createDrawable,
  scrambleText,
  Timeline,
  Scope,
} from "animejs";

export type { Timeline as TimelineClass, Scope as ScopeClass } from "animejs";

/** Motion budget constants — enforced by review, referenced by factories. */
export const MOTION_BUDGET = {
  /** Never more than this many concurrently playing timelines per page. */
  maxConcurrentTimelines: 3,
  /** Absolute cap for any intro sequence (ms), curtain included. */
  maxIntro: 3200,
  /** Force-recovery watchdog for any overlay intro (ms). */
  introWatchdog: 6000,
} as const;
