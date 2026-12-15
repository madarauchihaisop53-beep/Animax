"use client";

import { RefObject } from "react";
import { createAnimatable, animate } from "@/lib/anim/engine";
import { EASE } from "@/lib/anim/easings";
import { useAnimeScope } from "./useAnimeScope";

type CardEls = {
  /** the element that receives 3D tilt (usually the poster frame) */
  tiltRef: RefObject<HTMLElement | null>;
  /** optional glare/highlight layer that follows the pointer */
  glareRef?: RefObject<HTMLElement | null>;
};

/**
 * Sophisticated card interaction:
 * - (hover: hover) devices: pointer-tracked 3D tilt + glare follow, spring
 *   back to rest on leave (createAnimatable = one reactive tween per prop).
 * - touch / tier C: squash press-spring only.
 * - keyboard/TV focus is never touched (focus styles stay CSS).
 */
export function useCardMotion({ tiltRef, glareRef }: CardEls) {
  useAnimeScope(({ tier, onCleanup }) => {
    const el = tiltRef.current;
    if (!el) return;

    const hoverable = window.matchMedia("(hover: hover)").matches;
    const glare = glareRef?.current ?? null;

    if (!hoverable || tier === "C") {
      const down = () => animate(el, { scale: 0.972, duration: 160, ease: "outQuad" });
      const up = () => animate(el, { scale: 1, duration: 460, ease: EASE.backOut });
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointerleave", up);
      onCleanup(() => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointerleave", up);
      });
      return;
    }

    const anim = createAnimatable(el, {
      rotateX: 240,
      rotateY: 240,
      scale: 380,
      ease: "out(3)",
    });
    onCleanup(() => anim.revert());

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      anim.rotateX(-py * 7);
      anim.rotateY(px * 7);
      anim.scale(1.035);
      if (glare) {
        glare.style.opacity = "1";
        glare.style.transform = `translate(${px * 52}%, ${py * 52}%)`;
      }
    };
    const onLeave = () => {
      anim.rotateX(0);
      anim.rotateY(0);
      anim.scale(1);
      if (glare) glare.style.opacity = "0";
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    onCleanup(() => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    });
  }, []);
}
