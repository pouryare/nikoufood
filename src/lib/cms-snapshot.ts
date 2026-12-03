import { articlesEnabled, getNavigation, getSiteSettings, getTheme, getUi } from '@/lib/cms'

/**
 * The layout reads the same handful of globals on every request. `cached()` in
 * cms.ts already keeps the database out of the hot path, but the five lookups and
 * the Payload resolution still repeat. This module memoizes the whole snapshot in
 * process for a short window so repeat requests skip that work entirely.
 *
 * It is deliberately short-lived and cleared on every editor save (see
 * hooks/revalidate.ts), so content edits still appear on the next request.
 */
export type LayoutSnapshot = Awaited<ReturnType<typeof loadSnapshot>>

// How long a resolved snapshot is reused before it is rebuilt. Kept small: the
// snapshot is only a shortcut in front of the tagged CMS cache, not the source of
// truth, so a stale window here is bounded by the purge on save anyway.
const TTL_MS = 30_000

let value: LayoutSnapshot | null = null
let expires = 0
let pending: Promise<LayoutSnapshot> | null = null

async function loadSnapshot() {
  const [settings, theme, navigation, ui, showArticles] = await Promise.all([
    getSiteSettings(),
    getTheme(),
    getNavigation(),
    getUi(),
    articlesEnabled(),
  ])
  return { settings, theme, navigation, ui, showArticles }
}

/** The layout's CMS snapshot, rebuilt at most once per TTL window. */
export function getLayoutSnapshot(): Promise<LayoutSnapshot> {
  const now = Date.now()
  if (value && now < expires) return Promise.resolve(value)
  // Collapse concurrent misses (a burst of requests after a purge) into one build.
  if (pending) return pending
  pending = loadSnapshot()
    .then((next) => {
      value = next
      expires = Date.now() + TTL_MS
      return next
    })
    .finally(() => {
      pending = null
    })
  return pending
}

/** Drop the memoized snapshot so the next request rebuilds it. */
export function clearCmsSnapshot(): void {
  value = null
  expires = 0
}