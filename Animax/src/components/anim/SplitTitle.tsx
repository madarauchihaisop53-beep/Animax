"use client";

import { ElementType, Fragment, HTMLAttributes, useMemo, useRef } from "react";
import { createTimeline, stagger } from "@/lib/anim/engine";
import { DUR, EASE, STAGGER } from "@/lib/anim/easings";
import { useAnimeScope } from "./useAnimeScope";

type SplitTitleProps = {
  text: string;
  as?: ElementType;
  className?: string;
  style?: React.CSSProperties;
  /** ms before the word stagger begins (for staging inside page sequences) */
  delay?: number;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "className" | "style">;

/**
 * Typography choreography — words rise into place with a stagger.
 * Server-renders the final markup (visible without JS); animation is an
 * enhancement applied after hydration. Accessible via aria-label.
 *
 * Spaces live BETWEEN the inline-block word spans (a trailing space inside an
 * inline-block collapses and would fuse words together).
 */
export function SplitTitle({
  text,
  as: Tag = "h1",
  className,
  style,
  delay = 0,
  ...rest
}: SplitTitleProps) {
  const ref = useRef<HTMLElement | null>(null);
  const words = useMemo(() => text.split(" "), [text]);

  useAnimeScope(() => {
    const root = ref.current;
    if (!root) return;
    const wordEls = Array.from(root.querySelectorAll("[data-split-word]"));
    if (!wordEls.length) return;
    const tl = createTimeline({ autoplay: true });
    tl.add(
      wordEls,
      {
        y: [22, 0],
        opacity: [0, 1],
        delay: stagger(STAGGER.words),
        duration: DUR.entrance,
        ease: EASE.expoOut,
      },
      delay,
    );
    return () => {
      tl.pause();
    };
  }, [text, delay]);

  return (
    <Tag ref={ref as never} className={className} style={style} aria-label={text} {...rest}>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          {i > 0 ? " " : null}
          <span aria-hidden className="inline-block will-change-transform" data-split-word>
            {w}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
