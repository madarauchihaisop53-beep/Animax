"use client";

/**
 * Motion capability detection — the hard gate for every animation in the app.
 * - prefers-reduced-motion: reduce ⇒ NO animation is ever created.
 * - Device tiers let us pick lighter choreography on mid-range Android.
 */

export type DeviceTier = "A" | "B" | "C";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
export function getDeviceTier(): DeviceTier {
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (nav.connection?.saveData) return "C";
    const mem = nav.deviceMemory ?? 8;
    if (mem <= 2) return "C";
    if (mem <= 4) return "B";
    return "A";
  } catch {
    return "A";
  }
}
