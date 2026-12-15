"use client";

/**
 * ANIMAX choreography library — pure timeline factories.
 * Each factory takes a root element, queries only inside it, and returns a
 * Timeline the caller owns (pause/revert on unmount). No React imports here.
 *
 * All placement values are smoke-verified Anime.js v5 semantics:
 * absolute ms positions, "<" (parallel with previous), "-=n" (overlap).
 */
import {
  animate,
  createDrawable,
  createTimeline,
  scrambleText,
  set,
  stagger,
  Timeline,
} from "./engine";
import { DUR, EASE, STAGGER } from "./easings";

const qsa = (root: HTMLElement, sel: string): HTMLElement[] =>
  Array.from(root.querySelectorAll(sel)) as HTMLElement[];

/* ------------------------------------------------------------------ */
/* 1. Cinematic logo introduction                                      */
/* ------------------------------------------------------------------ */

export function introTimeline(
  root: HTMLElement,
  opts: { quick?: boolean; onComplete?: () => void } = {},
): Timeline {
  const { quick = false, onComplete } = opts;
  const tl = createTimeline({
    defaults: { ease: EASE.expoOut },
    autoplay: true,
    onComplete,
  });

  // Blue monogram: three strokes draw themselves (quick tier draws them as
  // one fast pass — the mark is the identity and must never disappear).
  const paths = Array.from(root.querySelectorAll<SVGPathElement>("[data-intro-stroke]"));
  if (paths.length) {
    const drawables = createDrawable(paths);
    tl.add(
      drawables,
      {
        draw: ["0 0", "0 100%"],
        duration: quick ? 520 : 750,
        delay: stagger(quick ? 0 : 90),
        ease: EASE.quintInOut,
      },
      0,
    );
  }

  // Peak spark (decorative — skipped on quick tier)
  const spark = root.querySelector<SVGElement>("[data-intro-spark]");
  if (spark && !quick) {
    tl.add(spark, { opacity: [0, 1], scale: [0.4, 1], duration: 420, ease: EASE.backOut }, 620);
  }

  // Wordmark — ANIMAX characters rise into place.
  const chars = qsa(root, "[data-intro-char]");
  if (chars.length) {
    tl.add(
      chars,
      {
        y: [30, 0],
        opacity: [0, 1],
        delay: stagger(quick ? 18 : 26),
        duration: quick ? 500 : 640,
      },
      quick ? 160 : 380,
    );
  }

  // Sweep line
  const sweep = root.querySelector<HTMLElement>("[data-intro-sweep]");
  if (sweep) {
    tl.add(sweep, { scaleX: [0, 1], duration: quick ? 420 : 520, ease: EASE.quintInOut }, quick ? 480 : 980);
  }

  // Tagline resolves out of scrambled glyphs (quick tier: simple fade).
  const tagline = root.querySelector<HTMLElement>("[data-intro-tagline]");
  if (tagline) {
    if (quick) {
      tl.add(tagline, { opacity: [0, 1], duration: 420 }, 700);
    } else {
      tl.add(tagline, { opacity: [0, 1], duration: 300 }, 1080);
      tl.add(
        tagline,
        {
          textContent: scrambleText({
            text: tagline.dataset.text || "PREMIUM ANIME · CINEMATIC EXPERIENCE",
            chars: "░▒▓<>/\\|—·+*",
            duration: 720,
            ease: "inOutQuad",
            revealDelay: 120,
          }),
          duration: 760,
        },
        1080,
      );
    }
  }

  return tl;
}

/** Curtain lift that reveals the site. */
export function introExitTimeline(
  root: HTMLElement,
  opts: { onComplete?: () => void } = {},
): Timeline {
  const { onComplete } = opts;
  const tl = createTimeline({
    defaults: { ease: EASE.quintInOut },
    autoplay: true,
    onComplete,
  });
  const content = root.querySelector<HTMLElement>("[data-intro-content]");
  if (content) {
    tl.add(content, { scale: 1.05, opacity: 0, duration: 520, ease: EASE.expoOut }, 0);
  }
  tl.add(root, { yPercent: -100, duration: DUR.curtain }, 60);
  return tl;
}

/* ------------------------------------------------------------------ */
/* 2. Hero artwork + typography choreography                           */
/* ------------------------------------------------------------------ */

export function heroTimeline(root: HTMLElement): Timeline {
  const tl = createTimeline({ defaults: { ease: EASE.expoOut }, autoplay: true });

  const art = root.querySelector<HTMLElement>("[data-hero-art]");
  if (art) {
    // Backdrop settles from a slow cinematic push-in to rest (rest opacity .6).
    tl.add(art, { scale: [1.12, 1], opacity: [0, 0.6], duration: 1500 }, 0);
  }

  const words = qsa(root, "[data-hero-word]");
  if (words.length) {
    tl.add(words, { y: [26, 0], opacity: [0, 1], delay: stagger(STAGGER.words), duration: 700 }, 180);
  }

  const chipsWrap = root.querySelector<HTMLElement>("[data-hero-chips]");
  const chips = chipsWrap ? (Array.from(chipsWrap.children) as HTMLElement[]) : [];
  if (chips.length) {
    tl.add(chips, { y: [16, 0], opacity: [0, 1], delay: stagger(STAGGER.chips), duration: 560 }, 430);
  }

  const sub = root.querySelector<HTMLElement>("[data-hero-sub]");
  if (sub) {
    tl.add(sub, { y: [18, 0], opacity: [0, 1], duration: 620 }, 720);
  }

  const ctaWrap = root.querySelector<HTMLElement>("[data-hero-cta]");
  const cta = ctaWrap ? (Array.from(ctaWrap.children) as HTMLElement[]) : [];
  if (cta.length) {
    tl.add(
      cta,
      {
        y: [14, 0],
        opacity: [0, 1],
        scale: [0.965, 1],
        delay: stagger(STAGGER.cta),
        duration: 600,
      },
      960,
    );
  }

  return tl;
}

/* ------------------------------------------------------------------ */
/* 3. Page-header introduction (runs per navigation — our page intro)   */
/* ------------------------------------------------------------------ */

export function pageIntroTimeline(root: HTMLElement): Timeline {
  const tl = createTimeline({ defaults: { ease: EASE.expoOut }, autoplay: true });

  const tick = root.querySelector<HTMLElement>("[data-intro-tick]");
  if (tick) {
    set(tick, { transformOrigin: "50% 100%" });
    tl.add(tick, { scaleY: [0, 1], duration: 520, ease: EASE.quintInOut }, 0);
  }

  const words = qsa(root, "[data-split-word]");
  if (words.length) {
    tl.add(words, { y: [20, 0], opacity: [0, 1], delay: stagger(34), duration: 620 }, 120);
  }

  const sub = root.querySelector<HTMLElement>("[data-intro-sub]");
  if (sub) {
    tl.add(sub, { y: [14, 0], opacity: [0, 1], duration: 560 }, 400);
  }

  const actions = root.querySelector<HTMLElement>("[data-intro-actions]");
  if (actions) {
    tl.add(actions, { y: [12, 0], opacity: [0, 1], duration: 520 }, 540);
  }

  return tl;
}

/* ------------------------------------------------------------------ */
/* 4. Route transition (light crossfade — the Phase-3 upgrade is        */
/*    view-transition based; this is the safe base)                     */
/* ------------------------------------------------------------------ */

export function routeEnterAnimation(): void {
  const main = document.querySelector("main");
  if (!main) return;
  // Opacity only: animating transform on <main> would turn position:fixed
  // descendants (toasts, overlays) into absolutes for the duration.
  animate(main, { opacity: [0.35, 1], duration: 420, ease: EASE.expoOut });
}
