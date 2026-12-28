"use client";

/**
 * Motion capability detection — the hard gate for every animation in the app.
 * - prefers-reduced-motion: reduce ⇒ NO animation is ever created.
 * - Device tiers let us pick lighter choreography on mid-range Android.
 */

export type DeviceTier = "A" | "B" | "C";

let reducedMotionMql: MediaQueryList | null = null;
let hoverMql: MediaQueryList | null = null;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  if (!reducedMotionMql) reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  return reducedMotionMql.matches;
}

export function canHover(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  if (!hoverMql) hoverMql = window.matchMedia("(hover: hover)");
  return hoverMql.matches;
}

export function canAnimate(): boolean {
  return !prefersReducedMotion();
}

/**
 * A = full choreography · B = standard · C = light (Save-Data or ≤2GB RAM).
 * Deliberately NOT core-count gated: containers/VMs and some laptops report
 * 1–2 cores while being perfectly fast. Tier C keeps the logo intro (faster,
 * no scramble) but skips decorative flourishes.
 */
let cachedTier: DeviceTier | null = null;
export function getDeviceTier(): DeviceTier {
  if (cachedTier) return cachedTier;
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (nav.connection?.saveData) cachedTier = "C";
    else {
      const mem = nav.deviceMemory ?? 8;
      cachedTier = mem <= 2 ? "C" : mem <= 4 ? "B" : "A";
    }
  } catch {
    cachedTier = "A";
  }
  return cachedTier;
}
