"use client";

import { useEffect, useRef } from "react";
import { slideIndicator } from "@/lib/anim/micro";
import { canAnimate } from "@/lib/anim/motion";
import { usePressZone } from "@/components/anim";

/**
 * Mobile bottom navigation — a small pill-shaped glassmorphism tab bar with the
 * full primary navigation (Home, Movies, TV Shows, Anime, Genres). Shown below
 * `lg`; hidden on the watch page (the player owns the screen).
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, type NavItem } from "@/lib/constants";
import { NavIcon } from "./NavIcons";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.match) return item.match(pathname);
  return item.href === "/"
    ? pathname === "/"
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function MobileTabBar() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement | null>(null);
  const indRef = useRef<HTMLSpanElement | null>(null);
  const isWatch = pathname.startsWith("/watch/");
  usePressZone(barRef, !isWatch);

  // Sliding active indicator (anime.js) — snaps instantly under reduced motion.
  useEffect(() => {
    const sync = (animateMove: boolean) => {
      const bar = barRef.current;
      const ind = indRef.current;
      if (!bar || !ind) return;
      const active = bar.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active || active.offsetWidth === 0) {
        ind.style.opacity = "0";
        return;
      }
      if (!animateMove || !canAnimate()) {
        const base = bar.getBoundingClientRect();
        const t = active.getBoundingClientRect();
        ind.style.transform = `translateX(${t.left - base.left}px)`;
        ind.style.width = `${t.width}px`;
        ind.style.opacity = "1";
        return;
      }
      slideIndicator(ind, active, bar);
    };
    sync(true);
    const onResize = () => sync(false);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [pathname]);

  if (pathname.startsWith("/watch/")) return null;

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div ref={barRef} className="glass relative flex w-full max-w-md items-center justify-between gap-1 rounded-full px-2 py-1.5 shadow-[0_10px_36px_rgba(0,0,0,0.55)]">
        <span ref={indRef} className="nav-indicator" aria-hidden />
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tv-focus
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-1.5 transition-colors ${
                active
                  ? "bg-white/14 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
                  : "text-muted hover:text-white"
              }`}
            >
              {item.icon && <NavIcon icon={item.icon} />}
              <span className="text-[10px] leading-none font-semibold tracking-wide">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
