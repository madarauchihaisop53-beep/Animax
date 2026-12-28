"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useWatchlist, useContinueWatching, useRecentlyWatched } from "@/hooks/useLibrary";
import { slideIndicator } from "@/lib/anim/micro";
import { canAnimate } from "@/lib/anim/motion";
import { usePressZone } from "@/components/anim";

const NAV = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/movies", label: "Movies", icon: IconFilm },
  { href: "/anime", label: "Series", icon: IconTv },
  { href: "/genres", label: "Genres", icon: IconGrid },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const navRef = useRef<HTMLElement | null>(null);
  const indRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  // Press-spring on every header control (nav pills, buttons).
  usePressZone(barRef);

  // Keep the sliding indicator glued to the active pill (anime-scheduled).
  useEffect(() => {
    const sync = (animateMove: boolean) => {
      const nav = navRef.current;
      const ind = indRef.current;
      if (!nav || !ind) return;
      const active = nav.querySelector<HTMLElement>(".pill-nav-active");
      if (!active || active.offsetWidth === 0) {
        ind.style.opacity = "0";
        return;
      }
      if (!animateMove || !canAnimate()) {
        const base = nav.getBoundingClientRect();
        const t = active.getBoundingClientRect();
        ind.style.transform = `translateX(${t.left - base.left}px)`;
        ind.style.width = `${t.width}px`;
        ind.style.opacity = "1";
        return;
      }
      slideIndicator(ind, active, nav);
    };
    sync(true);
    const onResize = () => sync(false);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [pathname]);

  const watchlist = useWatchlist();
  const cw = useContinueWatching();
  const history = useRecentlyWatched();

  // Direct DOM transform via rAF avoids re-rendering the entire header on every scroll event.
  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = progressRef.current;
      if (!el) return;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      el.style.transform = `scaleX(${Math.max(0.02, p)})`;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <>
      <div
        ref={progressRef}
        className="scroll-progress"
        style={{ transform: "scaleX(0.02)" }}
        aria-hidden
      />
      <header className="glass-strong sticky top-0 z-50 border-x-0 border-t-0">
        <div ref={barRef} className="mx-auto flex h-16 w-full max-w-[1800px] items-center gap-2 px-4 sm:px-6 lg:h-[72px] lg:gap-3 lg:px-10">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5"
            aria-label="Animax home"
          >
            <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-azure-deep via-azure to-azure-soft shadow-[0_8px_24px_-8px_rgba(59,130,246,0.7)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
                <path d="M4 19 L12 4 L20 19" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M7.2 14 H16.8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </span>
            <span className="display-title hidden text-[1.65rem] leading-none tracking-[0.06em] sm:inline text-grad-blue">
              ANIMAX
            </span>
          </Link>

          <nav ref={navRef} aria-label="Primary" className="relative ml-2 hidden items-center gap-1 lg:flex">
            <span ref={indRef} className="nav-indicator" aria-hidden />
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`pill-nav flex items-center gap-2 ${isActive(pathname, href) ? "pill-nav-active" : ""}`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {label}
              </Link>
            ))}
          </nav>

          <form
            onSubmit={submitSearch}
            className="ml-auto hidden w-full min-w-[190px] max-w-[300px] items-center md:flex"
            role="search"
          >
            <div className="relative w-full">
              <IconSearch className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime, movies…"
                aria-label="Search"
                className="app-input h-10 w-full rounded-full pl-10 pr-4 text-sm 2xl:pr-16"
              />
              <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-faint 2xl:block">
                ENTER
              </kbd>
            </div>
          </form>

          <div className="ml-auto flex items-center gap-1 md:ml-2">
            <Link
              href="/search"
              className="btn-glass app-button h-10 px-3.5 text-sm md:hidden"
              aria-label="Search"
            >
              <IconSearch className="h-[18px] w-[18px]" />
            </Link>

            <Link
              href="/watchlist"
              aria-label={watchlist.length > 0 ? `My List (${watchlist.length})` : "My List"}
              className={`pill-nav relative flex items-center gap-2 ${isActive(pathname, "/watchlist") ? "pill-nav-active" : ""}`}
            >
              <IconBookmark className="h-[18px] w-[18px]" />
              <span className="hidden xl:inline">My List</span>
              {watchlist.length > 0 && (
                <span className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-1.5 text-[11px] font-bold leading-[18px] text-[#1a1206] shadow-[0_4px_12px_-2px_rgba(239,123,47,0.6)]">
                  {watchlist.length}
                </span>
              )}
            </Link>
            <Link
              href="/continue-watching"
              aria-label={cw.length > 0 ? `Continue Watching (${cw.length})` : "Continue Watching"}
              className={`pill-nav relative hidden items-center gap-2 lg:flex ${isActive(pathname, "/continue-watching") ? "pill-nav-active" : ""}`}
            >
              <IconPlayCircle className="h-[18px] w-[18px]" />
              <span className="hidden xl:inline">Continue</span>
              {cw.length > 0 && (
                <span className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-1.5 text-[11px] font-bold leading-[18px] text-[#1a1206] shadow-[0_4px_12px_-2px_rgba(239,123,47,0.6)]">
                  {cw.length}
                </span>
              )}
            </Link>
            <Link
              href="/recently-watched"
              aria-label={history.length > 0 ? `Watch History (${history.length})` : "Watch History"}
              className={`pill-nav relative hidden items-center gap-2 lg:flex ${isActive(pathname, "/recently-watched") ? "pill-nav-active" : ""}`}
            >
              <IconClock className="h-[18px] w-[18px]" />
              <span className="hidden xl:inline">History</span>
              {history.length > 0 && (
                <span className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-1.5 text-[11px] font-bold leading-[18px] text-[#1a1206] shadow-[0_4px_12px_-2px_rgba(239,123,47,0.6)]">
                  {history.length}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

/* Icons */
function IconHome({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}
function IconFilm({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="18" rx="3" />
      <path d="M7 3v18M17 3v18M2 9h20M2 15h20" />
    </svg>
  );
}
function IconTv({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="13" rx="2.5" />
      <path d="m7 2 5 4 5-4" />
    </svg>
  );
}
function IconGrid({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
    </svg>
  );
}
function IconSearch({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function IconBookmark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
    </svg>
  );
}
function IconPlayCircle({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="m10 8.5 6 3.5-6 3.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}
function IconClock({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}
