// Warm the caches after a deploy: the page cache (HTML) and the Next.js image optimizer.
//
// Two problems on a cold server, one script:
//   1. The first visitor to each page pays the server render (CMS reads + React). This
//      script GETs every public route so the in-memory + data caches are filled first.
//   2. The first visitor to a cold image pays the AVIF/WebP encode cost and can time out
//      (the "blank photo on first load" report). For each warmed page we extract every
//      optimizer + media URL and request it for both AVIF and WebP (via the Accept header)
//      so the variants are cached on disk before real traffic arrives.
//
// Usage:  node scripts/prewarm-images.mjs [baseUrl]
//   baseUrl defaults to $SITE_URL or https://nikoufood.ir
//
// Safe to run repeatedly: cached pages and images are served instantly.
// Best-effort: a failed route is logged and skipped, never fatal.

const BASE = (process.argv[2] || process.env.SITE_URL || 'https://nikoufood.ir').replace(/\/$/, '')

// Static routes worth warming. Detail pages (products, brands, articles) are discovered
// from the sitemap so this list stays small.
const STATIC_PAGES = ['/', '/about', '/products', '/network', '/contact']

// Accept headers to warm both negotiated image formats.
const ACCEPTS = [
  'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  'image/webp,image/apng,image/*,*/*;q=0.8',
]

const CONCURRENCY = 3
const RETRIES = 2

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'nikou-prewarm/1.0' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}

/** Every <loc> in the sitemap, as absolute URLs. Empty list on any failure. */
async function sitemapUrls() {
  try {
    const xml = await fetchText(`${BASE}/sitemap.xml`)
    const urls = []
    const re = /<loc>\s*([^<\s]+)\s*<\/loc>/g
    let m
    while ((m = re.exec(xml))) urls.push(new URL(m[1], BASE).toString())
    return urls
  } catch (err) {
    console.warn(`  sitemap: skipped (${err.message})`)
    return []
  }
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
  console.log(`Warming caches for ${BASE}`)

  // 1. HTML pass: every static route plus everything the sitemap lists (detail pages).
  const discovered = await sitemapUrls()
  const routes = [...new Set([...STATIC_PAGES.map((p) => `${BASE}${p}`), ...discovered])]
  const allImages = new Set()
  let pagesOk = 0
  await runPool(routes, async (url) => {
    try {
      const html = await fetchText(url)
      pagesOk++
      for (const u of extractImageUrls(html)) allImages.add(u)
    } catch (err) {
      console.warn(`  page ${url}: skipped (${err.message})`)
    }
  })
  console.log(`  pages: ${pagesOk}/${routes.length} warmed`)

  // 2. Image pass: each URL once per Accept variant.
  if (allImages.size === 0) {
    console.log('No image URLs found; page cache warmed only.')
    return
  }
  const jobs = []
  for (const url of allImages) for (const accept of ACCEPTS) jobs.push({ url, accept })

  let done = 0
  let ok = 0
  await runPool(jobs, async ({ url, accept }) => {
    const status = await warm(url, accept)
    done++
    if (status === 200 || status === 304) ok++
    if (done % 25 === 0 || done === jobs.length) console.log(`  warmed ${done}/${jobs.length} (${ok} ok)`)
  })

  console.log(`Done. ${pagesOk} pages and ${ok}/${jobs.length} image variants cached.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})