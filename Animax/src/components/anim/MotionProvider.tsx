"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { routeEnterAnimation } from "@/lib/anim/timelines";
import { canAnimate, getDeviceTier } from "@/lib/anim/motion";

/**
 * Global motion conductor. Mounted once in the root layout:
 * - publishes the device tier as <html data-motion-tier> for CSS gating
 * - plays the light route-enter crossfade on internal navigation
 */
export function MotionProvider() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    try {
      document.documentElement.dataset.motionTier = getDeviceTier();
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!canAnimate()) return;
    try {
      routeEnterAnimation();
    } catch {
      /* motion must never break navigation */
    }
  }, [pathname]);

  return null;
}
