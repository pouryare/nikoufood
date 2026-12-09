# WOW polish — implementation plan (v0.2.27)

Spec: `plans/wow-polish-spec.md`. Execute inline (executing-plans). TDD: repo has **no test runner** — add a zero-dep `node:test` smoke suite (`tests/wow-smoke.test.mjs`) asserting each item's hook exists in source (class/data-attr/keyframe) + no-JS/reduced-motion guards present. RED first (suite fails on main), then implement, GREEN, typecheck, lint, self-review, release.

## Global constraints
- No deps, no CMS/schema/migration changes, no new effect switches.
- All motion under existing global reduced-motion kill OR `@media (prefers-reduced-motion: no-preference)` / `(hover:hover)` guards.
- RTL-safe transforms; reuse `--nk-gold`, `--ease-out-expo`, `.panel`, `data-reveal` patterns.
- Local `next build` blocked by pre-existing sharp CPU issue → CI release smoke test is build proof (same as v0.2.26).

## Tests (write first, watch fail)
`tests/wow-smoke.test.mjs` using `node:test` + reads of source files (`src/app/(frontend)/globals.css`, component files). Cases per item hook:
1. hero: `hero-pour` class in Hero.tsx + CSS; delays reduced (no `delay(640)`).
6. intro: `stat-bar` in IntroSection + CSS fill keyframe tied to `[data-revealed]`.
7. sizes: `sizes-shake` class toggle in SizesPin + CSS keyframe.
8. showroom: `scroll-snap-type` in mobile `.product-rail` CSS.
9. finder: `[data-on]` gold rule for `.finder-row` in CSS.
11. table: `data-dishes-dim` in SofrehTable + CSS dim rule; pin pulse keyframe.
14. bento: `.bento-tile` hover transform using `--px/--py` in CSS under `(hover:hover)`.
15. partnership: `.partner-col:hover` lift/gold rule in CSS (class added in PartnershipSection).
16. chapters: Ken Burns keyframe on `.story-image img`.
17. board: `.board-photo img` grayscale rule.
18. gallery: `ProductGallery` client comp exists + used in ProductDetail; thumbs are buttons.
19. detail: `.pd-progress` element + scroll-timeline CSS (with fallback width).
20. calculator: `calc-pop` keyframe + keyed value span in NeedsCalculator.
21. articles: `.article-card-cover img:hover` scale + title underline rule.
22. contact: tab wipe keyframe class in contact page; success check class in LeadForm + dash keyframe CSS.
25. chrome: `.footer-link` underline anim; header progress element (`header-progress`) in Header.tsx.
27. (covered by 9/22 keyframes — assert `tabwipe`/`finder` animations use `--ease-out-expo` token in CSS.)
28. mobile: `@media (pointer: coarse)` min-height rule for kitchen/pack stages in CSS.
29. reduced-motion: Ken Burns/tilt/shake rules inside no-preference or covered by global kill (assert keyframes exist AND global kill snippet present — informational).
30. 404: `text-gold-sheen` on ۴۰۴ in not-found.tsx.

Run: `node --test tests/wow-smoke.test.mjs` → RED on main (all fail). Then implement → GREEN.

## Tasks (commits on branch `feat/wow-polish-v0.2.27`)
T1. Test harness (RED) — commit test only.
T2. CSS batch A (globals.css): items 6 bar, 8 snap, 9 finder glow, 11 dim/pulse CSS, 14 bento tilt, 15 partner hover, 16 kenburns, 17 board grayscale, 21 article hover, 25 footer underline, 28 coarse-pointer heights, keyframes (pour-shimmer, statfill, shake, kenburns, calcpop, checkdraw, tabwipe).
T3. Hero (1): pour overlay div + delays; conditional class when !ready3D && !image.
T4. Sizes (7): threshold crossing → add `.sizes-shake` to `.sizes-vis` for 300ms (respect reduced-motion branch already separate).
T5. Finder/Table hooks (9,11): add wrapper classes/attrs if CSS needs a hook (`partner-col`, `data-dishes-dim`); SofrehTable open state already exists.
T6. Partnership (15): add `partner-col` class to column panels.
T7. Gallery (18,19): new `src/components/detail/ProductGallery.tsx` client comp (main image + thumb buttons, crossfade via key+CSS), wire into ProductDetail (replace stage+gallery markup), add `.pd-progress` hairline element.
T8. Calculator (20): keyed span around month value + `calc-pop` class.
T9. Contact (22): keyed wrapper with `tabwipe` class around Partnership/Representation render; LeadForm success check SVG.
T10. Header progress (25): scroll listener → scaleX var on `.header-progress` div (rAF-throttled, cleanup).
T11. 404 (30): sheen class on numerals.
T12. Verify: full test suite GREEN, `pnpm typecheck`, eslint changed files. Self-review diff vs spec (executing-plans final review, inline self-review — no subagent tool here; ledger rulings).
T13. Release: bump 0.2.27 (package.json only — per repo history, version lives there; check if lockfile needs it: pnpm-lock records version? update via `pnpm install --lockfile-only` if it complains... actually pnpm-lock.yaml stores root version? It stores `specifiers`; version bump usually only package.json. CI uses package.json version for dispatch + tag for release. Match previous bump commits), branch already cut, commit per task, push, PR, watch docker CI, merge, tag v0.2.27, watch release, rerun deploy if timeout again.

## Rulings pre-logged
- Item 19 pack pop sound: only if PackShowcase exposes a lid callback easily; else ruling: skip sound, keep progress hairline. (Check during T7.)
- Item 28 touch full-screen sheets: ruling: CSS coarse-pointer sizing only (no new portal/sheet systems) — cost if wrong: phones get taller stages, not immersive sheets; acceptable patch scope.
- Item 29: ruling: rely on existing global reduced-motion kill + hover guards; assert in tests.
- Item 27: ruling: satisfied by 9/22 wipes reusing tokens; PageTransition unchanged.

## Verification criteria
- `node --test tests/wow-smoke.test.mjs` all pass; typecheck exit 0; eslint clean on touched files.
- PR docker build green; release pack+smoke green; GitHub release v0.2.27 published; deploy job green (rerun once if SSH timeout recurs, as v0.2.26).
