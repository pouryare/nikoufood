import { readFile, writeFile } from 'node:fs/promises'

const [base, backup, ...options] = process.argv.slice(2)
const apply = options.includes('--apply')
const manifest = options.find((option) => option.startsWith('--manifest='))?.slice(11)
const key = process.env.NIKOU_CMS_API_KEY
if (!base || !backup || !key || options.some((option) => option !== '--apply' && !option.startsWith('--manifest='))) {
  throw new Error('Usage: NIKOU_CMS_API_KEY=… node scripts/content/apply-approved-copy.mjs <base URL> <backup.json> [--apply] [--manifest=<file>]')
}

const edits = JSON.parse(await readFile(manifest || new URL('./approved-persian-copy.json', import.meta.url), 'utf8'))

async function request(route, init) {
  const response = await fetch(new URL(`/api/${route}`, base), {
    ...init,
    headers: { authorization: `users API-Key ${key}`, 'content-type': 'application/json' },
  })
  if (!response.ok) throw new Error(`${init?.method ?? 'GET'} ${route}: HTTP ${response.status} ${(await response.text()).slice(0, 250)}`)
  return response.json()
}

const operations = []
for (const [resource, fields] of Object.entries(edits)) {
  let route = resource
  const isGlobal = route.startsWith('globals/')
  let doc
  if (isGlobal) {
    doc = await request(`${route}?depth=0`)
  } else {
    const [collection, slug] = route.split('/')
    const result = await request(`${collection}?depth=0&draft=false&where[slug][equals]=${encodeURIComponent(slug)}`)
    if (result.docs.length !== 1) throw new Error(`Expected exactly one published document for ${resource}`)
    doc = result.docs[0]
    if (doc._status !== 'published') throw new Error(`${resource} is not published`)
    route = `${collection}/${doc.id}`
  }
  const previous = {}
  const changes = {}
  for (const [path, value] of Object.entries(fields)) {
    const [group, ...rest] = path.split('.')
    if (!(group in previous)) {
      previous[group] = doc[group] ?? null
      changes[group] = structuredClone(doc[group] ?? {})
    }
    if (rest.length === 0) {
      changes[group] = value
      continue
    }
    let target = changes[group]
    for (const segment of rest.slice(0, -1)) {
      if (target?.[segment] == null) throw new Error(`Missing field ${resource}:${path}`)
      target = target[segment]
    }
    target[rest.at(-1)] = value
  }
  operations.push({ route, method: isGlobal ? 'POST' : 'PATCH', previous, changes })
}

await writeFile(backup, JSON.stringify(operations.map(({ route, method, previous }) => ({ route, method, data: previous })), null, 2) + '\n', { flag: 'wx', mode: 0o600 })
console.log(`Prepared ${operations.length} CMS updates. Backup: ${backup}`)
if (apply) {
  for (const { route, method, changes } of operations) {
    await request(route, { method, body: JSON.stringify(changes) })
    console.log(`Updated ${route}`)
  }
}
