# Plan (revised): in-memory full-route cache, keep force-dynamic

## What changed from the first plan

The first plan assumed dropping [`force-dynamic`](../../src/app/(frontend)/layout.tsx:33)
for `revalidate = 3600` would keep the build database-free. A no-DB build proved
otherwise: without `force-dynamic`, `next build` prerenders every page, and each
prerender calls [`getCMS()`](../../src/lib/cms.ts:8) → `getPayload()`, which opens
a database connection. `unstable_cache` runs **during** the build, it does not
defer to the first request. So the build would fail against the dead database.

**Decision: keep `force-dynamic`.** The build stays database-free exactly as it is
today. Add a short-lived in-memory cache in front of the CMS snapshot so repeat
requests skip the CMS reads without any build-time prerender.

## Honest scope of the win

CMS reads are **already** cached across requests by
[`cached()`](../../src/lib/cms.ts:11) (`unstable_cache`, `revalidate: 3600`, tag
`cms`, persisted in `.next/cache`). So the database is not hit per request today.
What repeats per request under `force-dynamic` is the **React server render** plus
the cache lookups. The added in-memory layer collapses the five layout reads into
one memoized snapshot and removes repeated Payload/cache resolution within the TTL
window. This is a real but incremental gain — it does not turn pages into static
HTML. The post-upgrade crawl (below) is what removes the cold-start cost.

## Changes

### 1. In-memory snapshot cache
- `src/lib/cms-snapshot.ts` (new)
  - `getLayoutSnapshot()` memoizes the `Promise.all` of
    [`getSiteSettings`/`getTheme`/`getNavigation`/`getUi`/`articlesEnabled`](../../src/app/(frontend)/layout.tsx:63)
    in a module-level variable with a short TTL (e.g. 30–60s).
  - Exposes `clearCmsSnapshot()`.
- [`src/hooks/revalidate.ts`](../../src/hooks/revalidate.ts:11)
  - Call `clearCmsSnapshot()` inside `purge()` so an editor save drops the
    in-memory copy immediately (same path that clears the Next data cache).
  - Keep the existing `revalidateTag` call.
- [`src/app/(frontend)/layout.tsx`](../../src/app/(frontend)/layout.tsx:62)
  - Replace the inline `Promise.all([...])` with `getLayoutSnapshot()`.
  - Keep `export const dynamic = 'force-dynamic'`.

### 2. Holiday → client (kept, low risk, future-proofs a later static move)
- `src/components/effects/HolidayGate.tsx` (new, `'use client'`) computes
  [`activeHoliday()`](../../src/lib/holidays.ts:62) on the client clock (Tehran),
  renders [`Holiday`](../../src/components/effects/Holiday.tsx:25) only on a match,
  re-checks on focus/visibility and once a minute.
- Remove the server-side holiday call from the layout; render `<HolidayGate>`.
  (Under `force-dynamic` this is optional, but it removes the only date-dependent
  branch and makes the cached snapshot fully request-independent.)

### 3. Post-upgrade crawl (the main cold-start fix)
- Extend [`scripts/prewarm-images.mjs`](../../scripts/prewarm-images.mjs) — or add
  `scripts/warm-pages.mjs` — to first GET every public route (HTML pass, fills the
  in-memory + data cache), then warm image variants. Enumerate routes like
  [`sitemap.ts`](../../src/app/sitemap.ts:7).
- **Ship the script:** [`pack.sh`](../../scripts/release/pack.sh:26) copies
  `src public` into `tools/` but not `scripts/`; add `scripts`.
- **Run after health:** in [`cmd_upgrade`](../../deploy/nikou:1318), after
  `wait_healthy` (docker + native branches), invoke the crawler via the app
  runtime like [`run_app_script`](../../deploy/nikou:597). Best-effort and
  time-bounded: a failed crawl logs a warning and never fails the upgrade.

## Out of scope
- No `revalidate`/static generation (blocked by build-time DB, as proven).
- No HTML minification, no Arvan dashboard changes.

## Verification
- `pnpm typecheck` passes; `next build` still succeeds with a dead `DATABASE_URL`
  (the property we are preserving).
- Two sequential requests: second is served from the in-memory snapshot; an
  `/admin` edit reflects on the next request (purge clears the snapshot).
- Holiday shows client-side only for a matching date range.
- After upgrade: crawler runs, upgrade exits 0 even if the crawl errors.

## Release
- Bump version, commit, push, PR, merge, tag `v*`, apply on server, confirm the
  crawl runs and routes return 200.