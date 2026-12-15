"use client";

import { ElementType, HTMLAttributes, ReactNode, useRef } from "react";
import { createDrawable, animate, stagger } from "@/lib/anim/engine";
import { DUR, EASE } from "@/lib/anim/easings";
import { useAnimeScope } from "./useAnimeScope";

type DrawOnProps = {
  as?: ElementType;
  className?: string;
  /** selector (relative to the wrapper) for SVG geometry to stroke-draw */
  selector?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "className">;

/**
 * SVG decorative motion — when the wrapper scrolls into view, every matched
 * SVG path draws itself in (anime.js createDrawable). One-shot, IO-gated.
 */
export function DrawOn({
  as: Tag = "div",
  className,
  selector = "[data-draw]",
  children,
  ...rest
}: DrawOnProps) {
  const ref = useRef<HTMLElement | null>(null);

  useAnimeScope(() => {
    const root = ref.current;
    if (!root) return;
    const paths = Array.from(root.querySelectorAll<SVGGeometryElement>(selector));
    if (!paths.length) return;
    const drawables = createDrawable(paths);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        animate(drawables, {
          draw: ["0 0", "0 100%"],
          delay: stagger(110),
          duration: DUR.entranceLong,
          ease: EASE.quintInOut,
        });
      },
      { threshold: 0.3 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
    };
  }, [selector]);

  return (
    <Tag ref={ref as never} className={className} {...rest}>
      {children}
    </Tag>
  );
}
