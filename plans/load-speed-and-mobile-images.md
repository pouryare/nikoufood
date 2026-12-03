# Load-speed optimization + mobile placeholder photos

## REVISED diagnosis (after user feedback)
- On Brave, images load on the **second** load → this is a **cold image-optimizer timeout**, NOT an AVIF
  decode failure. First hit asks Next to encode AVIF (CPU-heavy) and times out → blank; once cached, instant.
- User wants to KEEP both AVIF + WebP. So the fix is to make the first hit fast, not to drop AVIF.
- Arvan item 4 (Brotli + edge HTML cache): cannot verify free-tier from here; give code-only fallbacks.

## Part A — Why some product "placeholder" photos don't load on the phone

The placeholder is the site-wide default product image (`butter-curl.webp`, a cut-out PNG/WebP) served
through Next's image optimizer at `/api/media/file/...`. Three likely causes, in order:

1. **AVIF negotiation over a CDN.** [`next.config.ts`](next.config.ts:31) sets `formats: ['image/avif','image/webp']`.
   The ArvanCloud CDN can cache the AVIF variant and serve it to a phone browser that can't decode AVIF,
   so the `<img>` fails silently. Fix: drop AVIF (serve WebP only) OR ensure the CDN respects `Vary: Accept`.
2. **`sizes` too large for the slot → optimizer timeout on first hit.** Cards ask for `22rem`/large widths;
   on a cold optimizer the AVIF encode is slow and the request can time out, leaving a blank image. WebP-only
   + correct `sizes` fixes this.
3. **Cut-out PNG/WebP transparency** rendered on a `data-fills` stage that expects JPEG: not a load failure but
   can look "missing". Lower priority.

Recommended fix (small, safe): WebP-only images, tighten `sizes`, and add a low-quality placeholder/blur.

## Part B — Load-speed recommendations (ordered by impact/effort)

### Quick wins (config only, no visual change)
- **Images: WebP-only** (`formats: ['image/webp']`) — faster first paint, no AVIF/CDN mismatch. Biggest single win.
- **Serve the pre-sized Payload `imageSizes`** (`thumb` 400 / `card` 960 / `hero` 1920 already generated in
  [`Media.ts`](src/collections/Media.ts:16)) instead of letting Next re-optimize the original. Use the
  `card`/`thumb` URL directly in cards → near-instant, cache-friendly.
- **Cache HTML at the edge**: the frontend is `force-dynamic`; the CDN (Arvan) can serve stale-while-revalidate
  for anonymous users. Configure a short edge TTL for HTML.
- **`minimumCacheTTL` already 31 days** — good; keep.

### Code-level
- **Lazy/async everything below the fold** — verify heavy client components (Three.js `ButterHeroScene`,
  `BrandMarkScene`, GSAP, Motion) are dynamically imported with `next/dynamic` + `ssr:false` and only mount
  near the viewport. The 3D hero is the heaviest asset.
- **Defer the 3D scenes** until after first paint / on `requestIdleCallback`, with the static image as the
  initial visual (Hero already has a `ready3D` swap — confirm it doesn't block).
- **Font loading**: confirm `next/font` `preload` + `display:swap` for the two woff2 fonts (already local).
- **Reduce `unstable_cache` misses**: the layout fetches 5 globals per request; all cached — fine.

### Server/infra
- **Enable Brotli/gzip** at Caddy/Arvan for HTML/JS/CSS.
- **HTTP/2 or /3** (Arvan provides) + keep `longCache` headers.
- **Pre-warm the image optimizer** after deploy (hit the top card/hero URLs once) so the first visitor isn't slow.

## Proposed scope for THIS iteration (small, shippable)
1. `next.config.ts`: `formats: ['image/webp']` (drop AVIF) — fixes most mobile "missing photo" cases.
2. Use Payload `card`/`thumb` sizes in `ProductCard` / `BrandPlate` / home cards (add a `size` to `MediaInfo`).
3. Confirm 3D scenes are `next/dynamic({ ssr:false })` and gated behind idle/viewport.
4. Add `blurDataURL`/placeholder for the default product image.
5. Verify Brotli + edge HTML cache at the CDN (may be a dashboard setting, not code).

## FINAL approved scope (v0.2.21)
1. **Pre-warm script** `scripts/prewarm-images.mjs` + `prewarm` npm script: after deploy, request the
   home page and top image URLs (hero, default product image, first cards) once so the optimizer caches them.
   Wire into the release/deploy step (and document `nikou` post-upgrade call).
2. **Serve pre-sized Payload images in cards**: extend `MediaInfo` with a `card`/`thumb` URL (from Payload
   `imageSizes`) and use it in `ProductCard`, `BrandPlate`, home cards → less optimizer work, AVIF still
   negotiated for originals.
3. **Blur/LQIP placeholder** for the default product image (and cards): `placeholder="blur"` +
   `blurDataURL` so a slow first image shows a soft preview, never blank.
4. **Hero preload + fetchPriority**: `<link rel="preload" as="image">` for the hero and `fetchPriority`
   high on hero, low on below-the-fold.
5. **Verify 3D scenes** (`ButterHeroScene`, `BrandMarkScene`) are `next/dynamic({ ssr:false })` and gated
   behind idle/viewport; fix if not.
6. Ship as v0.2.21 (branch, PR, merge, tag, release, deploy, pre-warm, verify).

## Notes
- Keep AVIF + WebP (user preference). The cold-timeout is solved by pre-warm + pre-sized + LQIP.
- Arvan Brotli/edge-cache is optional (dashboard); code changes don't depend on it.