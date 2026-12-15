/**
 * ANIMAX motion vocabulary — the single source of easing & timing truth.
 * Every animation in the app must use these named values so motion feels
 * like one art direction, not per-component improvisation.
 *
 * All strings are verified Anime.js v5 easing names (EaseStringParamNames).
 */
export const EASE = {
  /** Hero / entrance reveals — fast out, luxurious settle */
  expoOut: "outExpo",
  /** Secondary reveals */
  quintOut: "outQuint",
  /** Morphs, curtains, layout transitions */
  quintInOut: "inOutQuint",
  /** Small overshoot for playful micro-interactions */
  backOut: "outBack(1.7)",
  /** Ambient, breathing motion */
  sineInOut: "inOutSine",
} as const;

/** Duration budgets (ms). Entrances ≤ 700 · interactions ≤ 450 · micro ≤ 200. */
export const DUR = {
  entrance: 640,
  entranceLong: 900,
  interaction: 380,
  micro: 180,
  curtain: 850,
} as const;

/** Stagger budgets (ms/item). Grids ≤ 24ms, hero words ≤ 38ms. */
export const STAGGER = {
  grid: 24,
  words: 38,
  chips: 64,
  cta: 90,
} as const;
