# Animax — Anime.js Motion System · Audit & Implementation Plan

Status: **PROPOSAL — awaiting approval** (no implementation yet)
Date: 2026-12-06

---

## 1. Frontend audit (current state)

| Aspect | Finding |
|---|---|
| Stack | Next.js 16.5 (App Router) · React 19.3 · Tailwind 4.3 · TypeScript 5 |
| Components | 48 TSX (27 client islands), 12 server pages — server-first architecture |
| Animation libs | **NONE.** No anime.js / framer-motion / gsap / lottie installed |
| Current motion | 5 CSS keyframes: `fade-up`, `drift`, `shimmer`, `spin`, `pulse-soft`; hover transitions; ~20 usages |
| Risk points | 27 client components ⇒ every hook must clean up; mid-range Android is a named target |

## 2. Anime.js study — v5.0.1 (verified from the published package)

Installed fresh: `animejs@5.0.1` is the current release. v5 is modular and ships
the exact primitives this plan needs (71 exports verified from `dist/`):

| Capability | v5 API | Used for |
|---|---|---|
| Coordinated sequences | `createTimeline`, `Timeline`, `sync` | hero, intro, drawers |
| React-safe scoping + cleanup | `createScope`, `Scope`, `remove`, `cleanInlineStyles` | every mounted component |
| Staggered reveals | `animate` + `stagger()` | poster grids, episode lists |
| Pointer / reactive motion | `createAnimatable`, `Animatable`, `damp` | card tilt, glare follow |
| Scroll-linked motion | `onScroll`, `ScrollObserver` | hero parallax, hide-on-scroll nav |
| Text choreography | `splitText`, `split`, `text`, `scrambleText` | titles, logo wordmark |
| SVG decoration | `svg`, `createDrawable`, `morphTo`, `createMotionPath` | stroke-draw logo, ticks, arcs |
| Layout morphing (FLIP) | `createLayout`, `AutoLayout` | nav active-pill morph |
| Springs & easing | `spring`, `createSpring`, `eases`, `cubicBezier`, `steps` | shared motion vocabulary |
| GPU-friendly engine | `waapi` (WAAPIAnimation) | mid-range Android perf |
| Engine control | `engine`, `Timer`, `createTimer` | fps cap, offscreen pause |

**One engine rule:** anime.js becomes the single animation engine. CSS keyframes
stay ONLY for the trivial infinite `spin` (spinner) — documented exception.
No second JS animation library, ever. Simple color/border hover fades may stay
CSS (they are styling, not choreography).

## 3. System architecture

```
src/lib/anim/
  engine.ts       # anime.js config, waapi guard, motion budget constants
  motion.ts       # useReducedMotion(), deviceTier(), canAnimate()
  easings.ts      # named premium easings — the shared motion vocabulary
  timelines.ts    # pure timeline factories: heroTimeline(), pageIntro()...
  svg-motion.ts   # drawOn(), morph helpers, motion-path sparks
src/components/anim/
  MotionProvider.tsx   # global scope + reduced-motion + route-enter hook
  IntroOverlay.tsx     # cinematic logo introduction (session-once)
  Reveal.tsx           # IntersectionObserver-gated stagger container
  SplitTitle.tsx       # splitText line/char wrapper
  TiltCard.tsx         # createAnimatable pointer interaction
  useAnimeScope.ts     # per-component scope + dispose() on unmount
```

### Motion doctrine (the "premium, not busy" rules)

1. **Transform + opacity only** per frame (plus SVG dashoffset). Never
   width/top/blur/box-shadow per frame — glows stay static CSS.
2. **Named easings** (`easings.ts`): `expo.out` for entrances, `quint.inOut`
   for morphs, springs (`spring(1, 88, 12)`) for interactions. No ad-hoc curves.
3. **Duration budget:** entrances ≤ 700ms · interactions ≤ 450ms ·
   micro ≤ 200ms · full intro ≤ 2.4s (skippable).
4. **Play once** — reveals unobserve after firing. No looping motion except
   2 ambient loops site-wide (aurora drift, footer logo sweep), paused offscreen.
5. **Stagger cap:** ≤ 24ms/item, ≤ 10 items per wave on mobile (chunked).

### Performance (mid-range Android first-class)

- `waapi` engine for transform/opacity tweens (off-main-thread compositing).
- Device tier via `deviceMemory` / `hardwareConcurrency` / `saveData`:
  tier C (≤2GB or Save-Data) gets reduced variants (fade-only, no intro, no tilt).
- IntersectionObserver gating everywhere (no scroll listeners except anime's
  own `onScroll`, which is rAF-throttled by design).
- All animations live in `Scope`s → `scope.dispose()` in `useEffect` cleanup;
  `remove(targets)` before re-runs; no leaked listeners (verified per component).
- Budget: < 4ms scripting/frame during play; zero animation work when idle.

### Accessibility

- `prefers-reduced-motion: reduce` is a **hard gate** (`motion.ts` +
  scope `mediaQueries` branch): final states applied instantly or with 120ms
  opacity fades; no parallax, no tilt, no intro, no loops.

## 4. The nine systems

| # | System | Anime.js technique | Signature moment |
|---|---|---|---|
| 1 | Logo & page intros | `createDrawable` stroke-draw "A" → wordmark `splitText` char-rise → gold line sweep → curtain lift; `scrambleText` resolves the tagline. Session-once, skippable. Page headers: line-mask title + tick draw | The gold "A" draws itself on first visit |
| 2 | Hero choreography | Master `createTimeline`: backdrop settle (1.08→1), scrim reveal, title line masks (stagger 90ms), chips spring-stagger, CTA pop + sheen; `onScroll` parallax on art | Opening-credits feel |
| 3 | Grid / episode reveals | `animate` + `stagger(24)` rise/scale/opacity; episode thumbs clip-wipe (`clipPath: inset`) + text stagger; IO-gated, chunked | Rows unfurl like a shelf |
| 4 | Card interactions | `createAnimatable` pointer tilt + glare follow (`damp`), poster zoom + play-glyph spring on enter; press-state for touch; `(hover: hover)` gated | Cards feel physical |
| 5 | Nav & dropdowns | `createLayout` FLIP morph of active pill; drawer height + item stagger; hide-on-scroll-down header (`onScroll`) | Pill glides between items |
| 6 | Page transitions | Route-enter timeline on `main` (content rise + hero re-choreography); Next 16 `experimental.viewTransition` cross-fade (flagged, fallback enter-only); animated `loading.tsx` | Routes breathe, never flash |
| 7 | SVG decorative motion | `createDrawable` on logo, section ticks, footer edge-light; `createMotionPath` gold spark along hero divider (desktop-only); `morphTo` where we own shapes | Hand-drawn gold linework |
| 8 | Loading & skeletons | transform-only shimmer sweep; low-amplitude opacity breathe; loader = logo pulse + line sweep | Loading feels art-directed |
| 9 | Player micro-interactions | toolbar press springs; drawer/episode stagger; toast slide-ins; autoplay-next countdown **arc draw** + digit swap; gold sheen loop on Next (offscreen-paused) | The countdown ring |

## 5. Integration touch-points (nothing redesigned without approval)

Existing components to be WRAPPED (visuals unchanged at rest — motion only):
`Header`, `Footer`, `Hero`, `PageHeader`, `PosterCard`, `MediaRow`, `Skeleton`,
`Button`, `EpisodeList`, `WatchShell`, `PlayerSettings`, `GenreChips`,
`PaginatedGrid`, `GenreBrowser`, `ProgressViews`, `LibraryRows`, `EmptyState`,
`watch/layout.tsx` (page transitions), `loading.tsx` (new file).
Class replacements: `fade-up`/`stagger` → `Reveal`, `shimmer` → sweep,
`drift-a/b/c` → anime loops, `glow-border`/`poster-play` hover → `TiltCard`.
**`spin` spinner stays CSS.** All other visuals stay identical.

## 6. Phasing

- **Phase 1 — Foundation + Signature** (est. one session):
  engine/motion/easings/timelines core, MotionProvider, Reveal, SplitTitle,
  useAnimeScope, reduced-motion gate, IntroOverlay, hero choreography,
  page-header intros. Ships behind zero visual regressions.
- **Phase 2 — Content motion:** grid/episode reveals, TiltCard, skeletons.
- **Phase 3 — Chrome + Player:** nav FLIP pill, drawers, player micro-interactions,
  SVG decorations, page transitions.

Every phase: `tsc` + build + Playwright visual pass + mobile-profile perf
sample (rAF budget) before deploy. Rollback = remove MotionProvider mount.

## 7. Deliverable metrics

- 0 second animation engines; 1 dependency added (`animejs@5.0.1`, 131KB min ESM,
  tree-shaken via module imports — expected runtime share < 40KB).
- All 9 systems live; `prefers-reduced-motion` fully honored (automated check).
- Every created animation is scoped and disposed (no leaks after route changes —
  verified by heap-snapshot smoke test on watch pages).
