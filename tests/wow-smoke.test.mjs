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
  assert.match(css(), /\.board-photo img[^{]*grayscale/, 'board grayscale missing')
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
  assert.match(css(), /\.article-card-cover img:hover|\.article-card:hover \.article-card-cover img/, 'article cover zoom missing')
  assert.match(css(), /\.article-card[^{]*a[^{]*background-size/, 'title underline sweep missing')
})

test('22 contact: tab wipe + drawing success check', () => {
  assert.match(read('src/app/(frontend)/contact/page.tsx'), /tabwipe/, 'tab wipe missing')
  assert.match(read('src/components/forms/LeadForm.tsx'), /form-success-check/, 'success check missing')
  assert.match(css(), /@keyframes checkdraw/, 'checkdraw keyframe missing')
})

test('25 chrome: footer underline draw + header progress', () => {
  assert.match(css(), /\.footer-link[^{]*background/, 'footer underline missing')
  assert.match(read('src/components/layout/Header.tsx'), /header-progress/, 'header progress missing')
})

test('27 shared token: wipes use site ease', () => {
  assert.match(css(), /@keyframes tabwipe[^}]*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)|tabwipe[^}]*--ease-out-expo/, 'tabwipe should reuse expo ease')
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
