"use client";

import { ElementType, HTMLAttributes, ReactNode, useRef } from "react";
import { animate, stagger } from "@/lib/anim/engine";
import { DUR, EASE, STAGGER } from "@/lib/anim/easings";
import { useAnimeScope } from "./useAnimeScope";

type RevealProps = {
  as?: ElementType;
  className?: string;
  itemClassName?: string;
  /** rise distance in px */
  y?: number;
  /** per-item stagger in ms (budget: ≤ 24ms for grids) */
  staggerMs?: number;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "className">;

/**
 * IntersectionObserver-gated staggered reveal — plays ONCE when the block
 * enters the viewport, then disconnects. Direct children are the staggered
 * items (poster cards, episode tiles…).
 */
export function Reveal({
  as: Tag = "div",
  className,
  y = 26,
  staggerMs = STAGGER.grid,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useAnimeScope(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.children) as HTMLElement[];
    if (!items.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        animate(items, {
          opacity: [0, 1],
          y: [y, 0],
          scale: [0.975, 1],
          delay: stagger(staggerMs),
          duration: DUR.entrance + 40,
          ease: EASE.expoOut,
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(root);
    return () => {
      io.disconnect();
    };
  }, [y, staggerMs]);

  return (
    <Tag ref={ref as never} className={className} {...rest}>
      {children}
    </Tag>
  );
}
