"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { introExitTimeline, introTimeline } from "@/lib/anim/timelines";
import { MOTION_BUDGET } from "@/lib/anim/engine";
import { getDeviceTier } from "@/lib/anim/motion";
import type { Timeline } from "@/lib/anim/engine";

/**
 * Cinematic brand introduction — "ANIMAX in blue, in a beautiful font".
 * Draws the blue monogram, raises the Cinzel wordmark, resolves a scrambled
 * tagline, then lifts the curtain onto the site. Once per session, skippable
 * with any click/tap/key, fully disabled under prefers-reduced-motion.
 */

const WORDMARK = "ANIMAX";

/**
 * Hand-ramped blues across the wordmark — a per-character color ladder from
 * pale ice to deep royal. (Deliberately NOT background-clip: text: Chromium
 * drops clipped gradients on composited/animated elements, rendering glyphs
 * invisible. Solid paints survive every layer promotion.)
 */
const CHAR_COLORS = ["#dbeafe", "#a5c9fb", "#7db3f7", "#5b9df4", "#3b82f6", "#2f6fe0"];

export function IntroOverlay() {
  const [phase, setPhase] = useState<"hidden" | "play" | "exit" | "done">("hidden");
  const rootRef = useRef<HTMLDivElement>(null);
  const introTlRef = useRef<Timeline | null>(null);
  const exitTlRef = useRef<Timeline | null>(null);

  // Decide once on mount. The pre-paint script (layout.tsx) already added
  // html.animax-intro — the CSS gate made the overlay cover the FIRST paint.
  // We mirror that decision here; if it says no, unmount immediately.
  useEffect(() => {
    const show = document.documentElement.classList.contains("animax-intro");
    if (!show) {
      setPhase("done");
      return;
    }
    try {
      sessionStorage.setItem("animax:intro-seen", "1");
    } catch {
      /* private mode */
    }
    setPhase("play");
    return;
  }, []);

  // Scroll lock while the curtain is up. Released the moment the exit starts
  // — the overlay renders null at "done" but stays mounted, so an unmount
  // cleanup would never run (this lock was the site-wide scroll killer).
  useEffect(() => {
    if (phase === "play") {
      const prev = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.documentElement.style.overflow = prev;
      };
    }
    return;
  }, [phase]);

  // Build timelines (plain imports — no scope needed for a one-shot overlay;
  // everything is explicitly torn down here).
  useEffect(() => {
    if (phase !== "play" || !rootRef.current) return;
    const quick = getDeviceTier() === "C";
    try {
      introTlRef.current = introTimeline(rootRef.current, {
        quick,
        onComplete: () => setPhase("exit"),
      });
      rootRef.current.dataset.tlDuration = String(introTlRef.current.duration);
      rootRef.current.dataset.tlStarted = String(Math.round(performance.now()));
    } catch (err) {
      console.error("[animax:intro] choreography failed", err);
      setPhase("exit");
    }
    const watchdog = window.setTimeout(() => setPhase("exit"), MOTION_BUDGET.introWatchdog);
    return () => {
      window.clearTimeout(watchdog);
      introTlRef.current?.pause();
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "exit" || !rootRef.current) return;
    try {
      exitTlRef.current = introExitTimeline(rootRef.current, {
        onComplete: () => setPhase("done"),
      });
    } catch {
      setPhase("done");
    }
    const watchdog = window.setTimeout(() => setPhase("done"), MOTION_BUDGET.introWatchdog);
    return () => {
      window.clearTimeout(watchdog);
      exitTlRef.current?.pause();
    };
  }, [phase]);

  const skip = useCallback(() => {
    if (phase === "play") {
      introTlRef.current?.pause();
      setPhase("exit");
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "play") return;
    const onKey = () => skip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, skip]);

  // NOTE: we intentionally render the markup even while "hidden" — the server
  // must emit it so the pre-paint CSS gate (html.animax-intro) can reveal the
  // overlay on the very first frame. Visibility is CSS's job until "done".
  if (phase === "done") return null;

  return (
    <div
      ref={rootRef}
      data-intro-root
      onPointerDown={skip}
      role="presentation"
      aria-hidden
      className="fixed inset-0 z-[400] cursor-pointer select-none"
      style={{
        background:
          "radial-gradient(120% 100% at 50% 38%, #0b1226 0%, #060a14 55%, #04060c 100%)",
      }}
    >
      <div
        data-intro-content
        className="flex h-full w-full flex-col items-center justify-center px-6"
      >
        {/* Blue monogram — strokes draw themselves */}
        <svg
          width="132"
          height="132"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          style={{ filter: "drop-shadow(0 0 34px rgba(59,130,246,0.38))" }}
        >
          <path
            data-intro-stroke
            d="M26 100 L62 18"
            stroke="#7db3f7"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            data-intro-stroke
            d="M62 18 L98 100"
            stroke="#3b82f6"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            data-intro-stroke
            d="M43 66 L81 66"
            stroke="#5b9df4"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            data-intro-spark
            d="M62 6 l5 7 -5 7 -5 -7 z"
            fill="#7dd3fc"
            opacity="0"
          />
        </svg>

        {/* Wordmark — Cinzel, staggered character rise */}
        <div
          className="mt-7 flex overflow-hidden pb-1 font-cinzel"
          style={{
            fontSize: "clamp(2.6rem, 11vw, 5.4rem)",
            fontWeight: 600,
            letterSpacing: "0.16em",
            lineHeight: 1.05,
          }}
          aria-label={WORDMARK}
        >
          {WORDMARK.split("").map((ch, i) => (
            <span
              key={i}
              data-intro-char
              aria-hidden
              className="inline-block will-change-transform"
              style={{
                color: CHAR_COLORS[i % CHAR_COLORS.length],
                textShadow: "0 0 28px rgba(59,130,246,0.45)",
              }}
            >
              {ch}
            </span>
          ))}
        </div>

        {/* Sweep */}
        <div
          data-intro-sweep
          className="mt-4 h-[2px] w-[min(320px,70vw)] origin-left"
          style={{
            background:
              "linear-gradient(90deg, transparent, #60a5fa 18%, #93c5fd 50%, #60a5fa 82%, transparent)",
            transform: "scaleX(0)",
          }}
        />

        {/* Tagline — resolves from scramble */}
        <p
          data-intro-tagline
          data-text="PREMIUM ANIME · CINEMATIC EXPERIENCE"
          className="mt-6 text-[11px] font-semibold tracking-[0.42em] text-blue-200/80 sm:text-xs"
          style={{ opacity: 0 }}
        >
          PREMIUM ANIME · CINEMATIC EXPERIENCE
        </p>
      </div>

      {/* skip affordance */}
      <div className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-[10px] font-medium tracking-[0.32em] text-blue-200/40">
        TAP TO SKIP
      </div>
    </div>
  );
}
