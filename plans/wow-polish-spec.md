# WOW polish — spec (v0.2.27)

Scope approved by user list (2026-12-09): items **1, 6, 7, 8, 9, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 27, 28, 29, 30** from the read-only audit.
Pipeline: pourya (UI-only) → brainstorming (this doc) → plan → executing-plans → TDD → verification → release.

## Intent
Make the first impression cinematic and the quiet corners feel finished, without new effects competing with the existing hero moments (3D butter, travelling butter melt, scroll film). CSS-first; reuse existing tokens/primitives; every new motion respects `prefers-reduced-motion` and existing CMS effect switches.

## Reality check (already built — complete, don't rebuild)
- Item 7 (Sizes): `SizesPin` already emits `pop` on phase change (`src/components/home/SizesPin.tsx` update()). Missing: a cut *shake/impact* at the cut moment.
- Item 16 (chapters): `StoryChapters` already has `.chapters-progress` bar + counter. Missing: Ken Burns image zoom only.
- Item 9 (finder): rows already highlight (`data-on`) and panel swaps with stagger. Missing: selected row gold glow + smooth expand emphasis.
- Item 14 (bento): tiles already have cursor light (`--px/--py`). Missing: subtle tilt (shared TiltCard physics) — implement via CSS transform on hover using same vars, no new component.
- Item 1 (hero): words already parallax (`--sx/--px`), 3D fades in over still. Missing: gold "pour" loading shimmer behind still + slightly faster word stagger.

## Item specs
1. **Hero cinematic start**: gold pour shimmer overlay on `.hero-stage` visible only until `ready3D` (or when image mode, fade out quickly); reduce delays 80/200/320/520/640 → 40/120/220/380/480. No layout change.
6. **Intro numbers**: under each stat value add animated gold bar (`.stat-bar`) that fills 0→100% synced-ish with CountUp duration (CSS animation triggered by `[data-revealed]` on parent `.stat`). Rolling numbers variant gets same bar.
7. **Sizes impact**: at cut progress (~0.5) add one-shot tiny shake to `.sizes-vis canvas` via CSS class toggled in update() when crossing threshold (respect reduced-motion: update already early-returns). Pop sound already exists.
8. **Showroom phones**: `.product-rail` mobile already flex+scroll (76% peek). Make it deliberate: `scroll-snap-type: x mandatory`, `scroll-snap-align: start`, padding so first card inset, momentum scroll. Desktop pinned unchanged.
9. **Finder selected**: `[data-on]` row gets gold left border/glow + name gold fill persistent; inline panel expand uses grid-template-rows trick already? Add CSS transition on `.finder-inline` max-height/opacity via `data-on` parent. Panel key-change already remounts with stagger — keep.
11. **Table**: unchosen dishes dim to 55% when a dish is open (`.sofreh` `[data-open]` — check existing `data-on` on dim layer; add class on wrapper when open!==null via existing state, CSS only needs a hook: add `data-dishes-dim` attr in SofrehTable when open). After NooshJan done, steam: `.sofreh-steam` already exists for landing — extend visibility when overlay finished? Simplest: steam element pulses when `data-on` on overlay wrapper (NooshJan sets its own state; add CSS animation loop with delay). Keep minimal: dimming + pin pulse on open dish.
14. **Bento tilt**: tiles get `transform: perspective(...) rotateX/rotateY` from `--px/--py` normalized in CSS (calc), transition transform .3s; only `@media (hover:hover)`. Reuse TiltCard values (max 6deg).
15. **Partnership**: columns get hover lift (translateY -4px + gold border), cards stagger already via data-reveal `--i`; add gold edge sweep on hover (pseudo-element width anim). Buttons keep.
16. **Chapters**: `.story-image img` slow scale 1→1.08 over 6s alternate ease (Ken Burns), paused when chapter not `[data-on]`; transform-origin center. Reduced-motion global kill covers it.
17. **Board photos**: `.board-photo img` grayscale(35%) → 0 on hover/focus-within, transition 0.6s. Placeholder monogram unaffected (no img).
18. **ProductCard + detail gallery**: cards: verify lift exists in CSS (`.product-card` hover translate) — add if missing. Detail gallery thumbs become buttons swapping main image: ProductDetail is server component → extract small client `Gallery` wrapper OR simpler: `next/image` with state requires client comp. Create `src/components/detail/ProductGallery.tsx` (client) with crossfade (opacity transition on key change). Use in ProductDetail.
19. **Product detail progress + pack pop**: sticky stage gets gold progress hairline driven by scroll of right column? Simplest honest version: top hairline in `.pd-stage` filling via CSS scroll-timeline (`animation-timeline: scroll()` on body) with fallback full-width. Pack pop: PackShowcase already has sounds? Check; add `emitSound('pop')` hook if a lid-open callback exists, else skip with ledger ruling.
20. **Calculator result**: month number counts/pops: wrap value in span with key=result.month string so React remounts → CSS `@keyframes calc-pop` (scale 1.06→1, gold flash). Also tray cells already stagger. No logic change.
21. **Articles**: `.article-card-cover img` Ken Burns on hover (scale 1.06, 0.9s expo); title gold underline sweep via background-size trick on `.article-card h2 a`.
22. **Contact**: tab swap gold wipe: wrap tab content in keyed div with `animate-[tabwipe]` keyframe (clip-path inset anim + fade), key = tab. LeadForm success: replace static icon span with self-drawing gold check SVG (stroke-dash animation CSS class `.form-success-check`), keep success sound (already emitted).
25. **Footer/header chrome**: footer links gold underline draw on hover (`.footer-link` background-size anim, RTL-aware: origin right). Header reading progress hairline on inner pages: add to layout? Header is client; add scroll progress bar element in Header driven by scroll listener (scaleX). Home already has SectionMap pill — progress bar still fine/cohesive, subtle 2px gold.
27. **Transitions**: extend gold pour to finder panel swap + contact tab swap (covered by 9/22 keyframes reusing same ease/token) — no PageTransition changes.
28. **Mobile full-screen moments**: PackShowcase/KitchenDay on touch already have sheets? KitchenDay autoplays inline; ruling: add `fetchpriority`/poster none — instead: on coarse pointers, KitchenDay and pack stage get taller aspect via CSS `@media (pointer:coarse)` min-height increase. Honest small win, no JS.
29. **Reduced-motion beauty**: ensure above additions all inside `@media (prefers-reduced-motion: no-preference)` or rely on global kill (already sets transitions 0.01ms). Add explicit guard for Ken Burns/tilt (hover media already; reduced-motion kill handles duration). Document in plan.
30. **404 gold cursor trail**: GoldCursor is global deferred effect; 404 already benefits. Add explicit: not-found section gets `data-mood` already? Add a gold shimmer sweep on the ۴۰۴ numerals (`.text-gold-sheen` exists) + button molten already global. Minimal: apply `text-gold-sheen pour` to ۴۰۴ (check current class `text-gold/90` → sheen). No new systems.

## Invariants
- No CMS/schema/migration changes. No new deps. No new global effect switches (reuse existing where sensible; CSS-only items need none).
- LCP: hero still image stays priority, no added above-fold JS weight beyond tiny CSS + one small client gallery comp (product pages only).
- RTL first; all transforms direction-safe.
- Typecheck + lint + node:test smoke suite must pass; production build via CI release (local build blocked by sharp CPU issue — pre-existing).

## Approaches considered
A. **CSS-first completion (chosen)**: smallest diffs, reuses tokens/eases, low risk, all items shippable in one patch release.
B. New shared motion primitives library: cleaner long-term but large refactor, risk to working effects — rejected for patch.
C. Per-item bespoke JS animations: most control, highest regression/perf risk — rejected.

## Non-goals
Items 2,3,4,5,10,12,13,23,24,26,31 from audit (not selected). No copy changes except success check aria. No music enablement (item 3 not selected).
