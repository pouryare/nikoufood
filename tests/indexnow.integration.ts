import { getPayload } from 'payload'
import assert from 'node:assert/strict'
import { INDEXNOW_ORIGIN } from '../src/lib/seo/indexnow'

async function main() {
  const database = process.env.INDEXNOW_TEST_DATABASE_URL
  if (!database) throw new Error('Set INDEXNOW_TEST_DATABASE_URL to a fresh migrated local nikou_indexnow database')
  const url = new URL(database)
  if (url.hostname !== '127.0.0.1' || url.pathname !== '/nikou_indexnow') {
    throw new Error('This test requires a disposable local nikou_indexnow database')
  }
  Object.assign(process.env, {
    DATABASE_URL: database, PAYLOAD_SECRET: 'indexnow-isolated-verification',
    NODE_ENV: 'production', SITE_URL: INDEXNOW_ORIGIN, INDEXNOW_ENABLED: 'true',
  })
  const requests: string[][] = []
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), 'https://api.indexnow.org/indexnow')
    requests.push(JSON.parse(String(init?.body)).urlList)
    return new Response(null, { status: 200 })
  }
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  const pending = async () => (await payload.find({
    collection: 'payload-jobs', depth: 0, pagination: false,
    where: { and: [{ taskSlug: { equals: 'indexNowSubmit' } }, { completedAt: { exists: false } }] },
  })).docs
  const dispatch = async () => {
    const jobs = await pending()
    for (const job of jobs) {
      await payload.update({ collection: 'payload-jobs', id: job.id, data: { waitUntil: new Date(Date.now() - 1_000).toISOString() } })
    }
    await payload.jobs.run({ limit: 10 })
  }
  try {
    assert.equal((await payload.count({ collection: 'articles' })).totalDocs, 0, 'Use an empty test database')
    assert.equal((await payload.count({ collection: 'payload-jobs' })).totalDocs, 0, 'Use an empty test database')
    assert.equal((await payload.count({ collection: 'seo-redirects' })).totalDocs, 0, 'Use an empty test database')
    const draft = await payload.create({
      collection: 'articles', draft: true, data: { title: 'Scheduled test', slug: 'scheduled-test', _status: 'draft' },
    })
    assert.equal((await pending()).length, 0)
    await payload.jobs.queue({ task: 'schedulePublish', input: { type: 'publish', doc: { relationTo: 'articles', value: draft.id } }, waitUntil: new Date(Date.now() - 1_000) })
    await payload.jobs.run({ limit: 10 })
    const publicArticle = await payload.findByID({ collection: 'articles', id: draft.id, draft: false })
    assert.equal(publicArticle._status, 'published')
    assert.equal((await pending()).length, 1)
    await dispatch()
    assert.deepEqual(requests.pop()?.sort(), [INDEXNOW_ORIGIN + '/articles', INDEXNOW_ORIGIN + '/articles/scheduled-test'])
    await payload.update({ collection: 'articles', id: draft.id, draft: true, data: { title: 'Changed draft', slug: 'draft-slug', _status: 'draft' } })
    assert.equal((await pending()).length, 0)
    await payload.update({ collection: 'articles', id: draft.id, data: { title: 'Scheduled test', slug: 'scheduled-test', _status: 'published' } })
    assert.equal((await pending()).length, 0)
    await payload.update({ collection: 'articles', id: draft.id, data: { title: 'New name', slug: 'renamed-test', _status: 'published' } })
    assert.equal((await pending()).length, 1)
    await dispatch()
    assert.deepEqual(requests.pop()?.sort(), [INDEXNOW_ORIGIN + '/articles', INDEXNOW_ORIGIN + '/articles/renamed-test', INDEXNOW_ORIGIN + '/articles/scheduled-test'])
    await payload.delete({ collection: 'articles', id: draft.id })
    await dispatch()
    assert.deepEqual(requests.pop()?.sort(), [INDEXNOW_ORIGIN + '/articles', INDEXNOW_ORIGIN + '/articles/renamed-test'])
    console.log('PASS: production-schema Payload schedulePublish, draft save, unchanged publish, rename, delete, queue dispatch')
  } finally {
    await payload.destroy()
  }
}
main().then(() => process.exit(0)).catch((error) => { console.error(error); process.exit(1) })
