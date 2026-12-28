"use client";

import { RefObject } from "react";
import { pressSpring } from "@/lib/anim/micro";
import { useAnimeScope } from "./useAnimeScope";

/**
 * Applies press-spring feedback to every button/link inside the zone —
 * one hook for toolbars, nav bars and action rows. Focus styles untouched.
 */
export function usePressZone(ref: RefObject<HTMLElement | null>, active = true) {
  useAnimeScope(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("button, a[href]"));
    const offs = els.map((el) => pressSpring(el));
    return () => {
      for (const off of offs) off();
    };
  }, [active]);
}
