# Hero butter: dripping + traveller pat variant (v0.2.28)

## Intent
The hero butter becomes the travelling butter's origin: in `pat` mode the big 3D pat
melts, drips, slumps and shrinks toward the golden thread as the visitor scrolls, and
the small SVG traveller takes over from there. One butter, one story — first screen
to the rice. In `curl` mode (default) today's hero is unchanged except dripping.

## Goals
- Dripping on the current 3D hero: teardrops grow under the butter, stretch, detach,
  fall, and splash into a glossy puddle that slowly grows.
- CMS select `hero.butterVariant`: `curl` (default, today's look) | `pat` (the
  traveller pat as a 3D rounded box, turned 45° to echo the SVG traveller's diamond
  pose in ButterJourney). Switching back to curl restores everything, including
  the traveller's hero stop.
- Pat handoff: with scroll progress the pat slumps (squashes down, bulges out),
  drips faster, and shrinks/dips away toward the golden thread; the small traveller
  starts at the intro stop instead of hero (its `hero` stop is dropped in pat mode).
- Puddle: glossy flattened disc under the butter, grows with scroll + drip landings.

## Non-goals
- No `.glb` asset, no new dependency (`RoundedBoxGeometry` ships with three).
- No matching pat poster: the LCP curl still melts into the pat via the existing
  melt morph (that blur is exactly what sells a shape-change).
- Traveller stays SVG; only its hero stop is skipped in pat mode.

## Constraints
- Effects are CMS-toggleable already (`enable3D`); variant is content, lives on the
  HomePage hero group, needs one migration + hand-patched types (generate:types is
  blocked locally by the pre-existing sharp/CPU issue).
- `prefers-reduced-motion` / no-WebGL never mount the scene (existing gate in Hero).
- Low-power devices: fewer drips, no sparkles (existing pattern).
- Reuse `BUTTER_MATERIAL` so hero, pat and traveller-adjacent art all match.

## Approaches considered
1. **Chosen: CMS switch + procedural pat + handoff.** Both shapes live in one scene;
   editor flips one select. Pat is a rounded box (simpler than the curl mesh),
   slump/shrink driven by existing scroll progress ref. Traveller hero-stop skipped
   in pat mode so the two never duplicate.
2. Replace curl with pat outright — rejected: user wants to keep curl switchable.
3. Separate second scene/component — rejected: duplicates canvas, lights, gating.

## Design (as approved in conversation)
- `src/three/butter.ts`: add `createButterPatGeometry(w,h,d,r)` (RoundedBoxGeometry).
- `ButterHeroScene`: `variant` prop. `Pat` group: yaw 45°, cursor lean (damped,
  smaller than curl), sway; slump = `scaleY 1→0.6`, `scaleXZ 1→1.18` by progress;
  handoff = after p≈0.55 scale →0.15 and dip toward bottom-center. `Drips`: pool of
  teardrop meshes cycling grow→stretch→fall→splash-fade→respawn; rate scales with
  progress (and base rate in curl mode). `Puddle`: flattened glossy cylinder at
  y≈-1.05, scale grows with progress, pulses on landing.
- `Hero`: new `butterVariant` prop threaded to the scene.
- `Pages.ts` hero group: select field `butterVariant` (curl default). Migration adds
  `home_page_hero_butter_variant` varchar default 'curl'. Types hand-patched.
- Home `page.tsx`: passes variant; in pat mode filters `hero` out of traveller stops.
- Smoke tests lock the hooks.
