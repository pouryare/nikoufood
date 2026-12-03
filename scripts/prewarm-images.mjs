// Pre-warm the Next.js image optimizer after a deploy.
//
// The first visitor to a cold image pays the AVIF/WebP encode cost and can time out
// (the "blank photo on first load" report). This script fetches the key pages, extracts
// every optimizer + media URL from the HTML, and requests each one (for both AVIF and
// WebP via the Accept header) so they are cached on disk before real traffic arrives.
//
// Usage:  node scripts/prewarm-images.mjs [baseUrl]
//   baseUrl defaults to $SITE_URL or https://nikoufood.ir
//
// Safe to run repeatedly: cached images are served instantly.

const BASE = (process.argv[2] || process.env.SITE_URL || 'https://nikoufood.ir').replace(/\/$/, '')

// Pages whose images are worth warming. Keep small; the home page carries the hero + cards.
const PAGES = ['/', '/products', '/about', '/network', '/contact']

// Accept headers to warm both negotiated formats.
const ACCEPTS = [
  'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  'image/webp,image/apng,image/*,*/*;q=0.8',
]

const CONCURRENCY = 3
const RETRIES = 2

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'nikou-prewarm/1.0' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}

function extractImageUrls(html) {
  const urls = new Set()
  // Next optimizer URLs and raw media URLs in src / srcSet / content.
  const attrRe = /(?:src|srcSet|content)="([^"]+)"/g
  let m
  while ((m = attrRe.exec(html))) {
    for (const part of m[1].split(',')) {
      const AMP = String.fromCharCode(38) + 'amp;'
      const u = part
        .trim()
        .split(/\s+/)[0]
        .split(AMP).join(String.fromCharCode(38))
      if (!u) continue
      if (u.startsWith('/_next/image') || u.startsWith('/api/media/') || u.startsWith('/brand/') || u.startsWith('/home/')) {
        urls.add(new URL(u, BASE).toString())
      }
    }
  }
  return [...urls]
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function warm(url, accept) {
  let last = 'ERR'
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept, 'user-agent': 'nikou-prewarm/1.0' } })
      // Drain the body so the socket is freed for reuse.
      await res.arrayBuffer().catch(() => {})
      return res.status
    } catch (err) {
      last = `ERR ${err.message}`
      await sleep(400 * (attempt + 1))
    }
  }
  return last
}

async function runPool(items, worker) {
  const queue = [...items]
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift()
      await worker(item)
    }
  })
  await Promise.all(workers)
}

async function main() {
  console.log(`Pre-warming images for ${BASE}`)
  const all = new Set()
  for (const path of PAGES) {
    try {
      const html = await fetchText(`${BASE}${path}`)
      const found = extractImageUrls(html)
      for (const u of found) all.add(u)
      console.log(`  ${path}: ${found.length} image URLs`)
    } catch (err) {
      console.warn(`  ${path}: skipped (${err.message})`)
    }
  }

  if (all.size === 0) {
    console.log('No image URLs found; nothing to warm.')
    return
  }

  // Each URL warmed once per Accept variant.
  const jobs = []
  for (const url of all) for (const accept of ACCEPTS) jobs.push({ url, accept })

  let done = 0
  let ok = 0
  await runPool(jobs, async ({ url, accept }) => {
    const status = await warm(url, accept)
    done++
    if (status === 200 || status === 304) ok++
    if (done % 25 === 0 || done === jobs.length) console.log(`  warmed ${done}/${jobs.length} (${ok} ok)`)
  })

  console.log(`Done. ${ok}/${jobs.length} image variants cached.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})