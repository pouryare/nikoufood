// Renders the still image of the 3D pat (transparent background), the pat variant's instant
// fallback behind the live scene — the pat twin of butter.mjs.
//   node tools/render/butter-pat.mjs [outFile] [size]
import fs from 'node:fs/promises'
import path from 'node:path'
import { dataUrlToBuffer, openScene, root } from './browser.mjs'

const out = path.resolve(root, process.argv[2] || 'public/brand/butter-pat.webp')
const size = Number(process.argv[3] || 1400)

const { browser, page } = await openScene('tools/render/butter-entry.ts', { width: size, height: size })
const png = dataUrlToBuffer(await page.evaluate((s) => window.renderPat(s), size))
await browser.close()
await fs.mkdir(path.dirname(out), { recursive: true })
await fs.writeFile(out.endsWith('.png') ? out : out.replace(/\.webp$/, '.png'), png)
if (!out.endsWith('.png')) {
  // WebP conversion needs sharp, which the dev machine's CPU cannot run; convert the PNG with any
  // WebP encoder (e.g. PIL) — the PNG next to it is the render.
  console.log('wrote PNG; convert to WebP with e.g. Python PIL (sharp unavailable on this CPU)')
}
console.log('wrote', path.relative(root, out), `${size}px`)
