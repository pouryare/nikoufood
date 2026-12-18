// WOW polish (v0.2.27) smoke tests — zero-dep, run with: node --test tests/wow-smoke.test.mjs
// Each case asserts the shipped hook for one audit item exists in source.
// Written first (RED on main); implementation turns them GREEN.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(path.join(root, rel), 'utf8')
const css = () => read('src/app/(frontend)/globals.css')

test('1 hero: gold pour shimmer + faster stagger', () => {
  const hero = read('src/components/home/Hero.tsx')
  assert.match(hero, /hero-pour/, 'hero pour overlay missing')
  assert.doesNotMatch(hero, /delay\(640\)/, 'old 640ms CTA delay still present')
  assert.match(css(), /@keyframes hero-pour/, 'pour keyframe missing')
})

test('6 intro: stat fill bar', () => {
  assert.match(read('src/components/home/IntroSection.tsx'), /stat-bar/, 'stat-bar markup missing')
  assert.match(css(), /@keyframes statfill/, 'statfill keyframe missing')
})

test('7 sizes: cut impact shake', () => {
  assert.match(read('src/components/home/SizesPin.tsx'), /sizes-shake/, 'shake toggle missing')
  assert.match(css(), /@keyframes sizes-shake/, 'shake keyframe missing')
})

test('8 showroom: phone snap rail', () => {
  assert.match(css(), /scroll-snap-type:\s*x mandatory/, 'mobile snap missing')
})

test('9 finder: selected row gold emphasis', () => {
  assert.match(css(), /\.finder-row\[data-on\][^{]*\{[^}]*gold/, 'finder selected glow missing')
})

test('11 table: dim other dishes + pin pulse', () => {
  assert.match(read('src/components/home/SofrehTable.tsx'), /data-dishes-dim/, 'dim hook missing')
  assert.match(css(), /data-dishes-dim/, 'dim CSS missing')
  assert.match(css(), /@keyframes pin-pulse/, 'pin pulse missing')
})

test('14 bento: cursor tilt on tiles', () => {
  assert.match(css(), /\.bento-tile:hover[^{]*\{[^}]*rotate/, 'bento tilt missing')
})

test('15 partnership: hover lift + gold edge', () => {
  assert.match(read('src/components/home/PartnershipSection.tsx'), /partner-col/, 'partner-col class missing')
  assert.match(css(), /\.partner-col:hover/, 'partner hover missing')
})

test('16 chapters: Ken Burns image drift', () => {
  assert.match(css(), /@keyframes kenburns/, 'kenburns keyframe missing')
})

test('17 board: photo grayscale to color on hover', () => {
  assert.match(css(), /grayscale\(38%\)/, 'board grayscale missing')
})

test('18+19 product gallery: clickable thumbs + progress hairline', () => {
  const gallery = 'src/components/detail/ProductGallery.tsx'
  assert.ok(existsSync(path.join(root, gallery)), 'ProductGallery component missing')
  assert.match(read(gallery), /aria-pressed|onClick/, 'gallery thumbs not interactive')
  assert.match(read('src/components/detail/ProductDetail.tsx'), /ProductGallery/, 'ProductDetail not using gallery')
  assert.match(css(), /\.pd-progress/, 'pd-progress hairline missing')
})

test('20 calculator: popping result number', () => {
  const calcCss = read('src/components/products/calculator.css')
  const calc = read('src/components/products/NeedsCalculator.tsx')
  assert.match(calcCss + css(), /@keyframes calc-pop/, 'calc-pop keyframe missing')
  assert.match(calc, /calc-pop|key=\{[^}]*month/, 'result value not keyed/popping')
})

test('21 articles: cover zoom + title underline sweep', () => {
  assert.match(css(), /\.article-card:hover \.article-card-cover img/, 'article cover zoom missing')
  assert.match(css(), /\.article-card h2 a \{[^}]*background-size/, 'title underline sweep missing')
})

test('22 contact: tab wipe + drawing success check', () => {
  assert.match(read('src/app/(frontend)/contact/page.tsx'), /tabwipe/, 'tab wipe missing')
  assert.match(read('src/components/forms/LeadForm.tsx'), /form-success-check/, 'success check missing')
  assert.match(css(), /@keyframes checkdraw/, 'checkdraw keyframe missing')
})

test('25 chrome: footer underline draw + header progress', () => {
  assert.match(css(), /\.footer-link \{[^}]*background/, 'footer underline missing')
  assert.match(read('src/components/layout/Header.tsx'), /header-progress/, 'header progress missing')
})

test('27 shared token: wipes use site ease', () => {
  assert.match(css(), /@keyframes tabwipe[\s\S]{0,300}?\.tabwipe \{[^}]*--ease-out-expo|cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/, 'tabwipe should reuse expo ease')
})

test('28 touch: taller kitchen/pack stages on coarse pointers', () => {
  assert.match(css(), /@media \(pointer: coarse\)[^{]*\{[^}]*kitchen|pointer: coarse[\s\S]{0,400}min-height/, 'coarse-pointer stage sizing missing')
})

test('29 reduced motion: global kill-switch still present', () => {
  assert.match(css(), /prefers-reduced-motion: reduce/, 'reduced-motion guard missing')
})

test('30 404: gold sheen numerals', () => {
  assert.match(read('src/app/(frontend)/not-found.tsx'), /text-gold-sheen/, '404 sheen missing')
})

test('hero morph: still melts out as 3D curl melts in + trust word in front', () => {
  const hero = read('src/components/home/Hero.tsx')
  assert.match(hero, /hero-still/, 'still melt wrapper missing')
  assert.match(hero, /hero-curl3d/, '3d curl wrapper missing')
  assert.match(hero, /hero-trust-3d/, 'trust word 3d tilt missing')
  assert.match(hero, /hero-word-bottom[^"]*z-20/, 'trust word must sit in front of butter (z-20)')
  assert.match(css(), /\.hero-still\[data-morphed\]/, 'melt-out state missing')
  assert.match(css(), /\.hero-curl3d\[data-ready\]/, 'melt-in state missing')
  assert.match(css(), /\.hero-trust-3d \{[^}]*perspective/, 'trust tilt missing perspective')
})

test('hero variant: pat geometry + drips + CMS switch + traveller handoff', () => {
  assert.match(read('src/three/butter.ts'), /createButterPatGeometry/, 'pat geometry missing')
  const scene = read('src/components/three/ButterHeroScene.tsx')
  assert.match(scene, /variant/, 'scene variant prop missing')
  assert.match(scene, /function Pat/, 'Pat component missing')
  assert.match(scene, /function Drips/, 'Drips component missing')
  assert.match(scene, /function Puddle/, 'Puddle component missing')
  assert.match(read('src/globals/Pages.ts'), /butterVariant/, 'CMS select missing')
  assert.match(read('src/components/home/Hero.tsx'), /butterVariant/, 'Hero threading missing')
  assert.match(read('src/components/home/HomePage.tsx'), /patHero/, 'traveller handoff missing')
  assert.ok(existsSync(path.join(root, 'src/migrations/20261209_010000_hero_butter_variant.ts')), 'migration missing')
})

test('hero pat follow-up: pat poster is the still in pat mode, curl still only in curl mode', () => {
  const hero = read('src/components/home/Hero.tsx')
  assert.ok(existsSync(path.join(root, 'public/brand/butter-pat.webp')), 'pat poster missing')
  assert.match(hero, /butter-pat\.webp/, 'pat mode never shows the pat poster')
  assert.match(hero, /butterVariant === 'pat' \?/, 'still must switch by variant')
})

test('hero pat follow-up: drips spawn on the pat underside and land inside its puddle', () => {
  const scene = read('src/components/three/ButterHeroScene.tsx')
  assert.match(scene, /PAT_BOTTOM_Y/, 'pat drip start constant missing')
  assert.match(scene, /patDrips/, 'pat drips need their own spawn set')
  // The old shared -0.42 start floated inside the slab; pat drips must start at its underside.
  assert.doesNotMatch(scene, /variant === 'pat' \? -0\.42/, 'old in-slab drip start still present')
})

test('hero pat follow-up: traveller intro stop sits inside the intro column, not the gutter', () => {
  const intro = read('src/components/home/IntroSection.tsx')
  assert.doesNotMatch(intro, /left: '-1\.5rem'/, 'intro stop still in the left gutter (rail overlap)')
  assert.match(intro, /data-butter-stop="intro"/, 'intro stop missing')
})

test('admin follow-up: API-key + password eye buttons flip to the RTL inline-end corner', () => {
  const scss = read('src/app/(payload)/custom.scss')
  assert.match(scss, /api-key__visibility-button[^}]*inset-inline-end/, 'api-key eye still pinned right in RTL')
  assert.match(scss, /api-key__visibility-button--with-regenerate[^}]*inset-inline-end/, 'eye+regenerate pair still pinned right in RTL')
  assert.match(scss, /field-type\.password[^}]*padding-inline-end/, 'password input needs end padding for the eye slot')
})

test('locked spec: puddle starts at zero and grows by drip landings (blob + satellites)', () => {
  const scene = read('src/components/three/ButterHeroScene.tsx')
  assert.match(scene, /landings/, 'puddle must count drip landings')
  assert.match(scene, /PUDDLE_FULL_LANDINGS/, 'landing-growth span constant missing')
  assert.match(scene, /satellite/i, 'scattered satellite drops missing')
  assert.match(scene, /onLand/, 'drips must feed landing count to the puddle')
})

test('locked spec: travelling butter is one continuous element with CMS overlap/gap/curl switches', () => {
  const tb = read('src/components/home/ButterJourney.tsx')
  assert.match(tb, /continuous/, 'continuous hero-to-intro leg missing')
  assert.match(tb, /overlapMode/, 'overlap mode switch missing')
  assert.match(tb, /gapMode/, 'gap mode switch missing')
  const pages = read('src/globals/Pages.ts')
  assert.match(pages, /overlapMode/, 'CMS overlapMode field missing')
  assert.match(pages, /gapMode/, 'CMS gapMode field missing')
  assert.match(pages, /curlJourney/, 'CMS curlJourney field missing')
})

test('locked spec: admin refresh (regenerate) button radii mirror to RTL logical edges', () => {
  const scss = read('src/app/(payload)/custom.scss')
  assert.match(scss, /api-key__regenerate-button[^}]*border-start-start-radius/, 'regenerate inner (start) edge not squared logically')
  assert.match(scss, /api-key__regenerate-button[^}]*border-end-end-radius/, 'regenerate outer (end) edge radius not restored')
  assert.match(scss, /relationship-add-new__add-button[^}]*border-start-start-radius/, 'relationship add-button not mirrored')
  assert.match(scss, /api-key__input-wrap input[^}]*border-start-end-radius/, 'api-key input inner (end) edge not squared logically')
})

test('puddle: CMS puddleShow switch defaults hidden and gates the scene puddle only', () => {
  const pages = read('src/globals/Pages.ts')
  assert.match(pages, /puddleShow/, 'CMS puddleShow field missing')
  assert.match(pages, /حوضچهٔ کرهٔ آب‌شده/, 'puddleShow Persian label missing')
  const scene = read('src/components/three/ButterHeroScene.tsx')
  assert.match(scene, /puddleShow \? <Puddle/, 'puddle must mount only when puddleShow is on')
  const page = read('src/components/home/HomePage.tsx')
  assert.match(page, /hero\.puddleShow === true/, 'page must pass puddleShow as strictly-true (default hidden)')
  assert.ok(existsSync(path.join(root, 'src/migrations/20261210_010000_hero_puddle_show.ts')), 'puddle migration missing')
  assert.match(read('src/migrations/index.ts'), /20261210_010000_hero_puddle_show/, 'puddle migration not registered')
})

test('tehran reps restored: map card lists Nikou + Tamino (east) + Aras (west) as official representatives', () => {
  const sec = read('src/components/home/NetworkSection.tsx')
  assert.match(sec, /name: 'نیکو اعتماد'/, 'main company row missing in map card')
  assert.match(sec, /name: 'طعمینو'[\s\S]*?region: 'شرق تهران'/, 'Tamino east row missing')
  assert.match(sec, /name: 'ارس'[\s\S]*?region: 'غرب تهران'/, 'Aras west row missing')
  assert.match(sec, /نمایندهٔ رسمی نیکو اعتماد در شرق تهران/, 'Tamino official-representative role missing')
  assert.match(sec, /نمایندهٔ رسمی نیکو اعتماد در غرب تهران/, 'Aras official-representative role missing')
  const map = read('src/components/map/NetworkMap.tsx')
  assert.match(map, /network-map-partner-detail/, 'partner detail line not rendered in card')
})

test('network page: Tamino east card is present beside the Aras west card', () => {
  const page = read('src/app/(frontend)/network/page.tsx')
  assert.match(page, /title: 'شرق تهران: طعمینو'/, 'Tamino east card missing on /network')
  assert.match(page, /title: 'غرب تهران: ارس'/, 'Aras west card missing on /network')
  assert.match(page, /نمایندهٔ رسمی نیکو اعتماد، مسئول پخش و توزیع محصولات نیکو اعتماد در شرق تهران/, 'Tamino card copy missing')
  assert.match(page, /نمایندهٔ رسمی نیکو اعتماد، مسئول پخش و توزیع محصولات نیکو اعتماد در غرب تهران/, 'Aras card copy missing')
})
