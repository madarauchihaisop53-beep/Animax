"use client";

/**
 * Micro-interaction factories — shared springs for press feedback,
 * mount entrances and indicator slides. All anime.js, all scoped-cleaned.
 */
import { animate, createTimeline, Timeline } from "./engine";
import { DUR, EASE } from "./easings";

/** Squash-and-spring press feedback for buttons/links. */
export function pressSpring(el: HTMLElement): () => void {
  const down = () => {
    animate(el, { scale: 0.955, duration: DUR.micro, ease: "outQuad" });
  };
  const up = () => {
    animate(el, { scale: 1, duration: 420, ease: EASE.backOut });
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointerleave", up);
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointerleave", up);
  };
}

/** Entrance spring for conditionally-mounted UI (hints, popovers, toasts). */
export function springInTimeline(
  el: HTMLElement,
  opts: { y?: number; scale?: number; duration?: number } = {},
): Timeline {
  const { y = 12, scale = 0.94, duration = 460 } = opts;
  const tl = createTimeline({ autoplay: true });
  tl.add(el, { opacity: [0, 1], y: [y, 0], scale: [scale, 1], duration, ease: EASE.expoOut }, 0);
  return tl;
}

/**
 * Sliding indicator (nav pills, tab bar): measures the target element and
 * eases the indicator to its box. No-op safely when either is missing.
 */
export function slideIndicator(
  indicator: HTMLElement | null,
  target: HTMLElement | null,
  container?: HTMLElement | null,
  duration = 520,
): void {
  if (!indicator || !target) return;
  const base = container ?? indicator.parentElement;
  if (!base) return;
  const br = base.getBoundingClientRect();
  const tr = target.getBoundingClientRect();
  animate(
    indicator,
    {
      x: tr.left - br.left,
      width: tr.width,
      duration,
      ease: EASE.quintInOut,
    },
  );
  indicator.style.opacity = "1";
}
