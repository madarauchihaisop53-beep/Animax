"use client";

import { ReactNode, useRef } from "react";
import { pageIntroTimeline } from "@/lib/anim/timelines";
import { useAnimeScope, SplitTitle } from "@/components/anim";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Page introduction: tick draws itself, title words rise, subtitle & actions
  // settle — every internal navigation gets a composed entrance.
  useAnimeScope(() => {
    const root = rootRef.current;
    if (!root) return;
    const tl = pageIntroTimeline(root);
    return () => {
      tl.pause();
    };
  }, [title]);

  return (
    <div ref={rootRef} className="relative overflow-hidden border-b border-white/[0.06] pt-10 pb-8">
      <div className="aurora">
        <div className="aurora-blob drift-a aurora-gold" style={{ width: 420, height: 420, top: "-220px", left: "12%", opacity: 0.16 }} />
        <div className="aurora-blob drift-b aurora-amber" style={{ width: 360, height: 360, top: "-200px", left: "55%", opacity: 0.1 }} />
        <div className="aurora-blob drift-c aurora-azure" style={{ width: 340, height: 340, top: "-180px", left: "78%", opacity: 0.12 }} />
      </div>
      <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div>
          <div className="flex items-center gap-3">
            <span data-intro-tick className="section-tick" />
            <SplitTitle
              as="h1"
              text={title}
              className="display-title text-white"
              style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}
            />
          </div>
          {subtitle ? (
            <p data-intro-sub className="mt-2.5 ml-[18px] max-w-2xl text-sm text-muted sm:text-base">
              {subtitle}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div data-intro-actions className="flex items-center gap-3">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}
