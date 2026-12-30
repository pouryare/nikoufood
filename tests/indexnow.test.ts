import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { PayloadRequest } from 'payload'
import { INDEXNOW_KEY, INDEXNOW_ORIGIN, indexNowEnabled, submitIndexNow } from '../src/lib/seo/indexnow'
import { indexNowBeforeChange, indexNowAfterChange, indexNowBeforeDelete, indexNowAfterDelete, indexNowGlobalChange } from '../src/lib/seo/indexnow-hooks'

test('root verification file contains a valid persistent key', () => {
  assert.match(INDEXNOW_KEY, /^[a-zA-Z0-9-]{8,128}$/)
  assert.equal(readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), 'utf8'), INDEXNOW_KEY)
})

test('only opted-in production apex submits', () => {
  const env = { NODE_ENV: 'production', SITE_URL: INDEXNOW_ORIGIN, INDEXNOW_ENABLED: 'true' } as NodeJS.ProcessEnv
  assert.equal(indexNowEnabled(env), true)
  for (const override of [{ NODE_ENV: 'development' }, { INDEXNOW_ENABLED: 'false' }, { SITE_URL: 'https://staging.nikoufood.ir' }, { SITE_URL: 'http://localhost:3000' }, { SITE_URL: undefined }] satisfies Partial<NodeJS.ProcessEnv>[]) {
    assert.equal(indexNowEnabled({ ...env, ...override }), false)
  }
})

test('batches unique canonical paths and ignores disallowed paths', async () => {
  const calls: unknown[] = []
  const fetcher: typeof fetch = async (url, options) => {
    assert.equal(url, 'https://api.indexnow.org/indexnow')
    assert.equal(options?.method, 'POST')
    assert.ok(options?.signal)
    calls.push(JSON.parse(String(options?.body)))
    return new Response(null, { status: 202 })
  }
  assert.equal(await submitIndexNow(['/articles/new', '/articles/old', '/articles/new', '/api/media', '/admin', '/articles/new?draft=true', 'https://staging.nikoufood.ir/articles/new'], fetcher), 2)
  assert.deepEqual(calls, [{ host: 'nikoufood.ir', key: INDEXNOW_KEY, urlList: [INDEXNOW_ORIGIN + '/articles/new', INDEXNOW_ORIGIN + '/articles/old'] }])
})

test('transient failures retry at most twice and permanent errors fail immediately', async () => {
  let attempts = 0
  const pause = async () => {}
  const fetcher: typeof fetch = async () => {
    attempts++
    if (attempts === 1) throw new Error('timeout')
    return new Response(null, { status: attempts === 2 ? 429 : 200 })
  }
  assert.equal(await submitIndexNow(['/articles/example'], fetcher, pause), 1)
  assert.equal(attempts, 3)
  for (const status of [403, 422, 503]) {
    attempts = 0
    await assert.rejects(submitIndexNow(['/articles/example'], async () => {
      attempts++
      return new Response(null, { status })
    }, pause), new RegExp(String(status)))
    assert.equal(attempts, status === 503 ? 3 : 1)
  }
})

type Doc = Record<string, unknown> & { id: number }
function fixture() {
  const docs: Record<string, Doc[]> = {
    articles: [], products: [], brands: [], 'seo-pages': [], 'seo-redirects': [],
  }
  const submissions: string[][] = []
  let visibility = 'auto'
  const errors: unknown[] = []
  let failQueue = false
  const req = {
    context: {},
    payload: {
      find: async ({ collection, where, draft }: { collection: string; where?: { and: Record<string, { equals: unknown }>[] }; draft?: boolean }) => {
        if (collection === 'payload-jobs') return { docs: submissions.map((paths) => ({ input: { paths } })) }
        if (['articles', 'brands', 'products'].includes(collection)) assert.equal(draft, false)
        return { docs: docs[collection].filter((doc) => (where?.and ?? []).every((condition) =>
          Object.entries(condition).every(([field, rule]) => doc[field] === rule.equals))) }
      },
      findGlobal: async () => ({ articlesVisibility: visibility }),
      jobs: { queue: async ({ task, input, req: jobReq }: { task: string; input: { paths: string[] }; req: unknown }) => {
        assert.equal(task, 'indexNowSubmit')
        assert.equal(jobReq, req)
        if (failQueue) throw new Error('queue unavailable')
        submissions.push(input.paths.sort())
      } },
      logger: { error: (error: unknown) => errors.push(error) },
    },
  } as unknown as PayloadRequest
  const change = async (collection: string, next: Doc, latestVersion?: Doc, saveDraft = false) => {
    const previous = docs[collection].find(({ id }) => id === next.id)
    const operation = previous ? 'update' as const : 'create' as const
    const hookArgs = { req, context: req.context, collection: { slug: collection }, operation, data: next }
    await indexNowBeforeChange({ ...hookArgs, originalDoc: latestVersion ?? previous } as unknown as Parameters<typeof indexNowBeforeChange>[0])
    if (!saveDraft) docs[collection] = [...docs[collection].filter(({ id }) => id !== next.id), next]
    return indexNowAfterChange({ ...hookArgs, doc: next, previousDoc: latestVersion ?? previous } as unknown as Parameters<typeof indexNowAfterChange>[0])
  }
  const remove = async (collection: string, id: number) => {
    const doc = docs[collection].find((item) => item.id === id)
    const args = { req, collection: { slug: collection }, id }
    await indexNowBeforeDelete(args as Parameters<typeof indexNowBeforeDelete>[0])
    docs[collection] = docs[collection].filter((item) => item.id !== id)
    await indexNowAfterDelete({ ...args, doc } as Parameters<typeof indexNowAfterDelete>[0])
  }
  return { docs, submissions, errors, change, remove, req, fail: () => { failQueue = true },
    async visibility(mode: string) {
      const previousDoc = { articlesVisibility: visibility }
      visibility = mode
      await indexNowGlobalChange({ req, previousDoc, doc: { articlesVisibility: mode }, global: { slug: 'site-settings' } } as Parameters<typeof indexNowGlobalChange>[0])
    } }
}

test('publication hooks use persisted public state, including scheduled publish, draft edits, slug changes and deletion', async () => {
  const previousEnv = { ...process.env }
  Object.assign(process.env, { NODE_ENV: 'production', SITE_URL: INDEXNOW_ORIGIN, INDEXNOW_ENABLED: 'true' })
  try {
    const f = fixture()
    const draft = { id: 1, slug: 'old', title: 'Draft', _status: 'draft' }
    await f.change('articles', draft)
    assert.deepEqual(f.submissions, [])
    // Payload schedulePublish calls payload.update with _status=published, invoking these same hooks.
    const published = { ...draft, _status: 'published', title: 'Published' }
    await f.change('articles', published)
    assert.deepEqual(f.submissions.pop(), ['/articles', '/articles/old'])
    const editedDraft = { ...draft, slug: 'draft-slug', title: 'An edited draft' }
    await f.change('articles', editedDraft, published, true)
    assert.deepEqual(f.submissions, [])
    await f.change('articles', { ...published, updatedAt: 'tomorrow' }, editedDraft)
    assert.deepEqual(f.submissions, [])
    const renamed = { ...published, slug: 'new', title: 'Updated' }
    await f.change('articles', renamed, editedDraft)
    assert.deepEqual(f.submissions.pop(), ['/articles', '/articles/new', '/articles/old'])
    await f.change('articles', { ...renamed, _status: 'draft' })
    assert.deepEqual(f.submissions.pop(), ['/articles', '/articles/new'])
    await f.remove('articles', 1)
    assert.deepEqual(f.submissions, [])
    await f.change('products', { id: 2, slug: 'butter', name: 'Butter', _status: 'published' })
    await f.change('products', { id: 2, slug: 'butter', name: 'New name', _status: 'published' })
    assert.deepEqual(f.submissions, [['/products/butter']])
    assert.deepEqual(f.submissions.pop(), ['/products/butter'])
    await f.remove('products', 2)
    assert.deepEqual(f.submissions.pop(), ['/products/butter'])
    assert.deepEqual(f.errors, [])
  } finally {
    process.env = previousEnv
  }
})

test('SEO exclusions, article visibility and enqueue errors respect publication', async () => {
  const previousEnv = { ...process.env }
  Object.assign(process.env, { NODE_ENV: 'production', SITE_URL: INDEXNOW_ORIGIN, INDEXNOW_ENABLED: 'true' })
  try {
    const f = fixture()
    const article = { id: 1, slug: 'example', title: 'Published', _status: 'published' }
    await f.change('articles', article)
    f.submissions.pop()
    await f.change('seo-pages', { id: 2, path: '/articles/example', noIndex: true })
    assert.deepEqual(f.submissions.pop(), ['/articles/example'])
    await f.change('articles', { ...article, content: 'Changed body' })
    assert.deepEqual(f.submissions, [])
    await f.change('seo-pages', { id: 2, path: '/articles/example', canonical: '/about' })
    assert.deepEqual(f.submissions, [])
    await f.remove('seo-pages', 2)
    assert.deepEqual(f.submissions.pop(), ['/articles/example'])
    await f.change('seo-pages', { id: 3, path: '/articles/nonexistent', title: 'Missing page' })
    assert.deepEqual(f.submissions, [])
    await f.visibility('hide')
    assert.deepEqual(f.submissions.pop(), ['/articles', '/articles/example'])
    await f.visibility('show')
    assert.deepEqual(f.submissions.pop(), ['/articles', '/articles/example'])
    f.fail()
    const updated = { ...article, title: 'New title' }
    assert.deepEqual(await f.change('articles', updated), updated)
    assert.equal(f.errors.length, 1)
  } finally {
    process.env = previousEnv
  }
})
