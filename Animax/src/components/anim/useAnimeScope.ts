"use client";

import { DependencyList, useEffect, useRef } from "react";
import { createScope, Scope } from "@/lib/anim/engine";
import { canAnimate, getDeviceTier, type DeviceTier } from "@/lib/anim/motion";

type SetupCtx = {
  scope: Scope;
  tier: DeviceTier;
  /** Register extra teardown (IOs, listeners…) to run with scope.revert(). */
  onCleanup: (fn: () => void) => void;
};

/**
 * React ↔ Anime.js bridge.
 * - Creates a Scope per component; EVERYTHING created inside is torn down on
 *   unmount via scope.revert() + registered cleanups (verified v5 semantics).
 * - Never creates anything when the user prefers reduced motion.
 */
export function useAnimeScope(
  setup: (ctx: SetupCtx) => void,
  deps: DependencyList = [],
): void {
  const setupRef = useRef(setup);
  useEffect(() => {
    setupRef.current = setup;
  });

  useEffect(() => {
    if (!canAnimate()) return;

    const scope = createScope({
      mediaQueries: {
        reduced: "(prefers-reduced-motion: reduce)",
        hoverHover: "(hover: hover)",
      },
    });

    const cleanups: Array<() => void> = [];
    scope.add(() => {
      try {
        setupRef.current({
          scope,
          tier: getDeviceTier(),
          onCleanup: (fn) => cleanups.push(fn),
        });
      } catch (err) {
        // Fail open: if choreography throws, remove the pre-paint hide gates so
        // content is never stuck invisible.
        document.documentElement.classList.remove("js-motion");
        console.error("[animax:motion] setup failed — motion disabled for this view", err);
      }
      return () => {
        for (const fn of cleanups.splice(0)) {
          try {
            fn();
          } catch {
            /* best-effort teardown */
          }
        }
      };
    });

    return () => {
      scope.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
