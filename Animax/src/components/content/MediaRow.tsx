"use client";

import Link from "next/link";
import { useRef } from "react";
import { animate, createTimeline, stagger } from "@/lib/anim/engine";
import { EASE } from "@/lib/anim/easings";
import { useAnimeScope } from "@/components/anim";
import { PosterCard, PosterCardItem } from "./PosterCard";

/**
 * Horizontally scrolling poster row with remote-friendly arrow buttons.
 * Works with TV remotes (focusable cards + chevrons) and touch/mouse.
 */
export function MediaRow({
  title,
  items,
  seeAllHref,
  cardHref,
}: {
  title: string;
  items: PosterCardItem[];
  seeAllHref?: string;
  cardHref?: (item: PosterCardItem) => string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Row choreography: tick grows in, cards stagger up when the row enters
  // view — plays once (IO), then the scope leaves everything at rest.
  useAnimeScope(() => {
    const root = sectionRef.current;
    if (!root) return;
    const tick = root.querySelector<HTMLElement>("[data-row-tick]");
    const cards = Array.from(root.querySelectorAll("[data-row-card]"));
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const tl = createTimeline({ autoplay: true });
        if (tick) {
          tl.add(tick, { scaleY: [0, 1], duration: 460, ease: EASE.quintInOut }, 0);
        }
        if (cards.length) {
          tl.add(
            cards,
            {
              opacity: [0, 1],
              y: [24, 0],
              scale: [0.972, 1],
              delay: stagger(26),
              duration: 560,
              ease: EASE.expoOut,
            },
            80,
          );
        }
        onCleanupTl(tl);
      },
      { threshold: 0.08, rootMargin: "0px 0px -5% 0px" },
    );
    io.observe(root);
    let tl: { pause: () => void } | null = null;
    const onCleanupTl = (t: { pause: () => void }) => {
      tl = t;
    };
    return () => {
      io.disconnect();
      tl?.pause();
    };
  }, [items.length, title]);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.85), behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <section ref={sectionRef} className="relative">
      <div className="mb-3.5 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <h2 className="text-display text-2xl text-white sm:text-3xl">
          <span data-row-tick className="mr-3 inline-block h-4 w-[3px] translate-y-[1px] rounded-full bg-gradient-to-b from-accent to-azure align-middle [transform-origin:50%_100%]" aria-hidden />
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {seeAllHref && (
            <Link
              href={seeAllHref}
              data-tv-focus
              className="rounded-full border border-line bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-muted hover:bg-white/12 hover:text-white"
            >
              See all →
            </Link>
          )}
          <button
            data-tv-focus
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollBy(-1)}
            className="glass hidden h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/16 sm:flex"
          >
            ◀
          </button>
          <button
            data-tv-focus
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollBy(1)}
            className="glass hidden h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/16 sm:flex"
          >
            ▶
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="row-scroller no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:gap-4 sm:px-6 lg:px-10"
      >
        {items.map((item, i) => (
          <div
            key={`${item.mediaType}-${item.id}-${i}`}
            data-row-card
            className="w-[140px] shrink-0 snap-start sm:w-[165px] lg:w-[190px]"
          >
            <PosterCard item={cardHref ? { ...item, href: cardHref(item) } : item} />
          </div>
        ))}
        {/* end spacer so last card can scroll to center on TVs */}
        <div className="w-2 shrink-0" aria-hidden />
      </div>
    </section>
  );
}
