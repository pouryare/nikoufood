# Hero butter: dripping + traveller pat variant — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native, inline — method pre-approved by the user) to implement this plan task-by-task.

**Goal:** Add animated dripping to the hero 3D butter and a CMS-switchable `pat` variant whose slump/shrink hands off to the small travelling butter, shipped together with the unreleased melt-morph + trust-word fixes as v0.2.28.

**Architecture:** One scene ([ButterHeroScene](src/components/three/ButterHeroScene.tsx)) gains a `variant` prop; `Pat` (procedural rounded box, 45° yaw) and `Curl` (existing) share cursor/scroll refs. A `Drips` pool and a `Puddle` mesh live inside the scene and run off the same refs. The variant is content: a select on the HomePage hero group, threaded Hero → scene, plus one migration; in pat mode the home page drops the `hero` stop from the traveller.

**Tech Stack:** React 19, three + @react-three/fiber + drei, Payload CMS 3, Tailwind v4.

**Spec:** [hero-pat-drip-spec.md](plans/hero-pat-drip-spec.md)

## Global Constraints

- `curl` is the default everywhere (CMS default, migration default, code fallback) — existing behaviour byte-identical when the field is untouched.
- No `.glb`, no new dependency (`RoundedBoxGeometry` ships with three).
- `prefers-reduced-motion` / no-WebGL / `wantsLessData` never mount the scene (existing gate).
- Low-power: fewer drips, no sparkles (existing pattern).
- Reuse `BUTTER_MATERIAL` from [butter.ts](src/three/butter.ts) for pat, drips, puddle (drips/puddle slightly glossier variant allowed).
- Edits via MCP filesystem tools only (user rule, supersedes apply_diff).
- `pnpm generate:types` is blocked locally (pre-existing sharp/CPU) — hand-patch [payload-types.ts](src/payload-types.ts) exactly as the generator would.

## Review Focus

1. Editor flips variant to `pat` but `enable3D` is off → still photo shows, traveller hero stop must NOT be dropped in a way that strands the journey (traveller starts at intro — fine either way; pin in Task 4 test).
2. Scrolling back up after handoff → pat must re-grow (progress is a pure function of scroll, no one-way latch).
3. Low-power device → drip count reduced, sparkles already off; scene must not allocate per-frame.
4. Variant field missing/null in old CMS rows (pre-migration deploy order) → code treats anything non-`pat` as curl.
5. Dripping while hero off-screen → `frameloop 'never'` already freezes the canvas; drip state must not jump on re-entry (clock-based, clamped dt).

---

### Task 1: Pat geometry in butter.ts

**Files:**
- Modify: [src/three/butter.ts](src/three/butter.ts) (append after `CURL_REST_ROTATION`)

**Interfaces:**
- Produces: `createButterPatGeometry(w?: number, h?: number, d?: number, r?: number): BufferGeometry` — waits: simpler fixed signature `createButterPatGeometry(width = 2.2, height = 0.85, depth = 1.5, radius = 0.18)`.

- [ ] Step 1: append export using `RoundedBoxGeometry` from 'three/examples/jsm/geometries/RoundedBoxGeometry.js' (check installed three version's export path first with grep).
- [ ] Step 2: `pnpm exec tsc --noEmit` passes for this file.

### Task 2: Drips + Puddle + Pat inside ButterHeroScene

**Files:**
- Modify: [src/components/three/ButterHeroScene.tsx](src/components/three/ButterHeroScene.tsx)

**Interfaces:**
- Consumes: `createButterPatGeometry` (Task 1), existing `pointer`/`progress` refs, `lowPower`.
- Produces: `HeroSceneProps.variant?: 'curl' | 'pat'`; internal `Pat`, `Drips`, `Puddle` components.
- Drips: pool of 5 (lowPower 2) teardrop meshes (`SphereGeometry` scaled, or lathe; sphere+cone merged is overkill — stretched sphere reads fine). Each drip cycles: attach under butter (x/z near bottom edge, y = butter bottom), grow 0→1 over ~1.2s, stretch, detach, fall with gravity-ish ease to puddle y, fade+respawn. Rate multiplier = 1 + p*2.2 in pat mode, 1 in curl mode. Use a per-drip ref array + one `useFrame` in `Drips` driving all; no per-frame allocation.
- Puddle: cylinder (radius 1.15, height 0.06) at y≈-1.1, glossy material; scale = 0.55 + p*0.75 (pat) / 0.5 + p*0.35 (curl) with a small pulse on drip landing (store landing time in a shared ref).
- Pat: group yaw π/4; damped lean toward cursor (half the curl's amounts), sway; slump by p: scaleY 1→0.62, scaleXZ 1→1.18; handoff: `h = smoothstep(0.55, 0.95, p)` → overall scale *= (1-h*0.85), position.y -= h*0.9, position.x toward 0. Dispose geometry on unmount like `Curl` does.

- [ ] Step 1: add `variant` to props; render `variant === 'pat' ? <Pat/> : <Curl/>` plus `<Drips/>` and `<Puddle/>` (puddle only needs to exist in both modes).
- [ ] Step 2: keep `onReady` first-frame announce in whichever group renders.
- [ ] Step 3: `tsc --noEmit` clean.

### Task 3: CMS field + migration + types

**Files:**
- Modify: [src/globals/Pages.ts](src/globals/Pages.ts) hero group (after `image` field, line ~88)
- Create: `src/migrations/20261209_010000_hero_butter_variant.ts`
- Modify: [src/migrations/index.ts](src/migrations/index.ts)
- Modify: [src/payload-types.ts](src/payload-types.ts) (HomePage.hero + HomePageSelect.hero)

**Interfaces:**
- Produces: `hero.butterVariant: 'curl' | 'pat'` (select, default 'curl', Persian labels matching house style).

- [ ] Step 1: add select field. Check house select syntax in Pages.ts (butter stops field ~line 299) and mirror it.
- [ ] Step 2: migration: `ALTER TABLE home_page ADD COLUMN IF NOT EXISTS hero_butter_variant varchar NOT NULL DEFAULT 'curl'`; down drops column. Register in index.
- [ ] Step 3: hand-patch types to mirror generator output for a select field.
- [ ] Step 4: `tsc --noEmit` clean.

### Task 4: Thread variant Hero → scene; traveller handoff

**Files:**
- Modify: [src/components/home/Hero.tsx](src/components/home/Hero.tsx) (prop `butterVariant`, pass to scene)
- Modify: [src/app/(frontend)/page.tsx](src/app/(frontend)/page.tsx) (find Hero usage + `butterStops` computation ~line 82-85)

**Interfaces:**
- Consumes: `hero.butterVariant` from Task 3.
- In page.tsx: `const patHero = home.hero?.butterVariant === 'pat'`; when patHero, filter `'hero'` out of `butterStops` (traveller starts at intro). Pass `butterVariant={home.hero?.butterVariant}` to Hero.

- [ ] Step 1: Hero prop + pass-through.
- [ ] Step 2: page.tsx wiring.
- [ ] Step 3: `tsc --noEmit` clean.

### Task 5: Smoke test + verification

**Files:**
- Modify: [tests/wow-smoke.test.mjs](tests/wow-smoke.test.mjs)

- [ ] Step 1: append case `hero variant: pat geometry + drips + CMS switch + handoff` asserting hooks: `createButterPatGeometry` in butter.ts, `variant` in ButterHeroScene, `butterVariant` in Pages.ts + Hero.tsx + page.tsx, migration file exists.
- [ ] Step 2: `node --test tests/wow-smoke.test.mjs` — all pass.
- [ ] Step 3: `pnpm exec tsc --noEmit` + eslint on touched files — clean (note pre-existing lint errors elsewhere, verified earlier, out of scope).

### Task 6: Release v0.2.28

- [ ] Step 1: bump `package.json` 0.2.27 → 0.2.28.
- [ ] Step 2: branch `feat/hero-pat-drip-v0.2.28`, commit all (incl. pre-existing melt/trust changes + spec/plan), push, open PR.
- [ ] Step 3: wait for PR docker-build CI green; merge.
- [ ] Step 4: tag `v0.2.28`, push; watch release workflow (pack + smoke + publish + deploy) to green; rerun failed jobs once if infra-flaky (prior precedent).
- [ ] Step 5: confirm GitHub release assets published.
