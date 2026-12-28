"use client";

import { RefObject, useEffect } from "react";
import { createAnimatable, animate } from "@/lib/anim/engine";
import { EASE } from "@/lib/anim/easings";
import { canAnimate, canHover, getDeviceTier } from "@/lib/anim/motion";

type CardEls = {
  /** the element that receives 3D tilt (usually the poster frame) */
  tiltRef: RefObject<HTMLElement | null>;
  /** optional glare/highlight layer that follows the pointer */
  glareRef?: RefObject<HTMLElement | null>;
};

/**
 * Sophisticated card interaction:
 * - (hover: hover) devices: pointer-tracked 3D tilt + glare follow, spring
 *   back to rest on leave (lazily allocated on first pointerenter so large
 *   grids pay zero eager animation setup cost).
 * - touch / tier C: squash press-spring only.
 * - keyboard/TV focus is never touched (focus styles stay CSS).
 */
export function useCardMotion({ tiltRef, glareRef }: CardEls) {
  useEffect(() => {
    if (!canAnimate()) return;
    const el = tiltRef.current;
    if (!el) return;

    const hoverable = canHover();
    const tier = getDeviceTier();
    const glare = glareRef?.current ?? null;

    if (!hoverable || tier === "C") {
      const down = () => animate(el, { scale: 0.972, duration: 160, ease: "outQuad" });
      const up = () => animate(el, { scale: 1, duration: 460, ease: EASE.backOut });
      el.addEventListener("pointerdown", down, { passive: true });
      el.addEventListener("pointerup", up, { passive: true });
      el.addEventListener("pointerleave", up, { passive: true });
      return () => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointerleave", up);
      };
    }

    let anim: ReturnType<typeof createAnimatable> | null = null;
    const ensureAnim = () => {
      if (!anim) {
        anim = createAnimatable(el, {
          rotateX: 240,
          rotateY: 240,
          scale: 380,
          ease: "out(3)",
        });
      }
      return anim;
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const a = ensureAnim();
      a.rotateX(-py * 7);
      a.rotateY(px * 7);
      a.scale(1.035);
      if (glare) {
        glare.style.opacity = "1";
        glare.style.transform = `translate(${px * 52}%, ${py * 52}%)`;
      }
    };
    const onLeave = () => {
      if (anim) {
        anim.rotateX(0);
        anim.rotateY(0);
        anim.scale(1);
      }
      if (glare) glare.style.opacity = "0";
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      anim?.revert();
    };
  }, [tiltRef, glareRef]);
}
