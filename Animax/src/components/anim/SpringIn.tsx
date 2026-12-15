"use client";

import { ElementType, HTMLAttributes, ReactNode, useRef } from "react";
import { springInTimeline } from "@/lib/anim/micro";
import { useAnimeScope } from "./useAnimeScope";

type SpringInProps = {
  as?: ElementType;
  className?: string;
  y?: number;
  scale?: number;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "className">;

/**
 * Mount-entrance spring — for conditionally rendered UI: hints, popovers,
 * toasts, drawer panels. Renders children untouched at rest (reduced-motion
 * simply skips the entrance).
 */
export function SpringIn({
  as: Tag = "div",
  className,
  y = 12,
  scale = 0.94,
  children,
  ...rest
}: SpringInProps) {
  const ref = useRef<HTMLElement | null>(null);

  useAnimeScope(() => {
    const el = ref.current;
    if (!el) return;
    const tl = springInTimeline(el, { y, scale });
    return () => {
      tl.pause();
    };
  }, []);

  return (
    <Tag ref={ref as never} className={className} {...rest}>
      {children}
    </Tag>
  );
}
