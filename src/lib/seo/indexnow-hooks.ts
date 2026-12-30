import { isDeepStrictEqual } from 'node:util'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionBeforeChangeHook, CollectionBeforeDeleteHook, GlobalAfterChangeHook, PayloadRequest } from 'payload'
import { indexNowEnabled, isPublicPath, staticPaths } from './indexnow'
import { documentPath } from './paths'

type ContentCollection = 'articles' | 'brands' | 'products'
type Snapshot = Map<string, unknown>
const contentCollections = ['articles', 'brands', 'products'] as const
const isContentCollection = (slug: string): slug is ContentCollection => contentCollections.some((item) => item === slug)

// Payload's previousDoc can be a newer draft. Read only the published main records.
async function published(req: PayloadRequest, collection: ContentCollection, id?: number | string) {
  return (await req.payload.find({
    collection, draft: false, depth: 0, pagination: false, req,
    where: { and: [{ _status: { equals: 'published' } }, ...(id === undefined ? [] : [{ id: { equals: id } }])] },
  })).docs
}

function contentData(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(contentData)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => !['id', 'createdAt', 'updatedAt', '_status', 'globalType'].includes(key))
      .map(([key, item]) => [key, contentData(item)]))
  }
  return value
}

async function articleVisibility(req: PayloadRequest, mode?: string | null) {
  const visibility = mode ?? (await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })).articlesVisibility
  return visibility === 'show' || (visibility !== 'hide' && (await published(req, 'articles')).length > 0)
}

async function filters(req: PayloadRequest) {
  const [seo, redirects] = await Promise.all([
    req.payload.find({ collection: 'seo-pages', depth: 0, pagination: false, req }),
    req.payload.find({ collection: 'seo-redirects', depth: 0, pagination: false, req }),
  ])
  return {
    seo: new Map(seo.docs.map((doc) => [doc.path, doc])),
    excluded: new Set([
      ...seo.docs.filter((doc) => doc.noIndex || (doc.canonical && doc.canonical !== doc.path)).map((doc) => doc.path),
      ...redirects.docs.map((doc) => doc.from),
    ]),
  }
}

async function snapshot(req: PayloadRequest, scope: string, id?: number | string, mode?: string | null): Promise<Snapshot> {
  const { seo, excluded } = await filters(req)
  const result: Snapshot = new Map()
  const add = (path: string, value: unknown) => {
    if (isPublicPath(path) && !excluded.has(path)) result.set(path, contentData(value))
  }
  const showArticles = await articleVisibility(req, mode)
  if (isContentCollection(scope)) {
    if (scope !== 'articles' || showArticles) {
      for (const doc of id === undefined ? [] : await published(req, scope, id)) {
        const path = documentPath(scope, doc.slug)
        if (!staticPaths.includes(path)) add(path, doc)
      }
    }
    // Detect the article index appearing/disappearing and meaningful card changes.
    if (scope === 'articles' && showArticles) {
      const articles = await published(req, 'articles')
      add('/articles', articles.slice(0, 24).map((doc) => {
        if (!('title' in doc)) return null
        return { slug: doc.slug, title: doc.title, excerpt: doc.excerpt, coverImage: doc.coverImage, publishedAt: doc.publishedAt }
      }))
    }
    return result
  }

  const paths = scope === 'site-settings' ? [] : staticPaths.slice()
  if (showArticles) paths.push('/articles')
  for (const collection of scope === 'site-settings' ? ['articles'] as const : contentCollections) {
    if (collection === 'articles' && !showArticles) continue
    for (const doc of await published(req, collection)) paths.push(documentPath(collection, doc.slug))
  }
  for (const path of paths) {
    const s = seo.get(path)
    add(path, {
      title: s?.title || null, description: s?.description || null, shareImage: s?.shareImage ?? null,
      cluster: s?.cluster || null, authorName: s?.authorName || null, reviewerName: s?.reviewerName || null,
      reviewedAt: s?.reviewedAt || null, sources: s?.sources ?? [], relatedPages: s?.relatedPages ?? [],
      faq: path.startsWith('/articles/') ? [] : s?.faq ?? [],
    })
  }
  return result
}

export function changedPaths(before: Snapshot, after: Snapshot) {
  return [...new Set([...before.keys(), ...after.keys()])].filter((path) =>
    !before.has(path) || !after.has(path) || !isDeepStrictEqual(before.get(path), after.get(path)))
}

async function queueChanges(req: PayloadRequest, before: Snapshot, after: Snapshot) {
  const changed = changedPaths(before, after)
  if (!changed.length) return
  // Coalesce rapid saves with jobs that cannot run yet. Processing or failed jobs
  // do not cover a new change.
  const { docs: pending } = await req.payload.find({
    collection: 'payload-jobs', depth: 0, pagination: false, req,
    where: { and: [
      { taskSlug: { equals: 'indexNowSubmit' } },
      { completedAt: { exists: false } },
      { processing: { not_equals: true } },
      { hasError: { not_equals: true } },
      { waitUntil: { greater_than: new Date().toISOString() } },
    ] },
  })
  const covered = new Set(pending.flatMap(({ input }) =>
    input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.paths) ? input.paths : []))
  const paths = changed.filter((path) => !covered.has(path))
  if (paths.length) {
    await req.payload.jobs.queue({ task: 'indexNowSubmit', input: { paths }, req,
      waitUntil: new Date(Date.now() + 60_000) })
  }
}

const state = (req: PayloadRequest) => (req.context.indexNowBefore ??= new Map<string, Snapshot>()) as Map<string, Snapshot>
const key = (scope: string, id?: number | string) => `${scope}:${id ?? 'create'}`
const warn = (req: PayloadRequest, error: unknown) => req.payload.logger.error({ err: error }, 'Could not queue IndexNow URL changes')

async function remember(req: PayloadRequest, scope: string, id?: number | string) {
  if (!indexNowEnabled()) return
  try {
    state(req).set(key(scope, id), await snapshot(req, scope, id))
  } catch (error) { warn(req, error) }
}

async function notify(req: PayloadRequest, scope: string, id: number | string, wasCreate = false) {
  if (!indexNowEnabled()) return
  const name = key(scope, wasCreate ? undefined : id)
  const before = state(req).get(name)
  state(req).delete(name)
  if (!before) return
  try {
    await queueChanges(req, before, await snapshot(req, scope, id))
  } catch (error) { warn(req, error) }
}

export const indexNowBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, collection, req }) => {
  await remember(req, collection.slug, operation === 'create' ? undefined : originalDoc?.id)
  return data
}
export const indexNowAfterChange: CollectionAfterChangeHook = async ({ doc, operation, collection, req }) => {
  await notify(req, collection.slug, doc.id, operation === 'create')
  return doc
}
export const indexNowBeforeDelete: CollectionBeforeDeleteHook = async ({ id, collection, req }) => {
  await remember(req, collection.slug, id)
}
export const indexNowAfterDelete: CollectionAfterDeleteHook = async ({ doc, id, collection, req }) => {
  await notify(req, collection.slug, id)
  return doc
}

export const indexNowGlobalChange: GlobalAfterChangeHook = async ({ doc, previousDoc, global, req }) => {
  if (!indexNowEnabled()) return doc
  try {
    if (global.slug === 'site-settings') {
      if (doc.articlesVisibility !== previousDoc?.articlesVisibility) {
        await queueChanges(req,
          await snapshot(req, 'site-settings', undefined, previousDoc?.articlesVisibility ?? 'auto'),
          await snapshot(req, 'site-settings', undefined, doc.articlesVisibility ?? 'auto'))
      }
      return doc
    }
    const eligible = await snapshot(req, 'seo-pages')
    const before: Snapshot = new Map()
    const after: Snapshot = new Map()
    const add = (path: string, oldValue: unknown, value: unknown) => {
      if (eligible.has(path)) {
        before.set(path, contentData(oldValue))
        after.set(path, contentData(value))
      }
    }
    if (global.slug === 'listing-pages') {
      const current = await req.payload.findGlobal({ slug: 'listing-pages', depth: 0, req })
      for (const section of contentCollections) add('/' + section, previousDoc?.[section], current[section])
    } else {
      const pagePaths: Record<string, string> = { 'home-page': '/', 'about-page': '/about', 'network-page': '/network',
        'representation-page': '/contact', 'partnership-page': '/contact' }
      const path = pagePaths[global.slug]
      // The admin may request populated relationships; compare both sides at depth zero.
      if (path) add(path, previousDoc, await req.payload.findGlobal({ slug: global.slug, depth: 0, req }))
    }
    await queueChanges(req, before, after)
  } catch (error) { warn(req, error) }
  return doc
}
