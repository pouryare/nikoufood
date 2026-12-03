import { getPayload } from 'payload'
import config from '@payload-config'
import { brands } from '../src/seed/content'

/**
 * Adds or updates ONLY the brands (safe to run on a live database).
 * Unlike `pnpm seed`, this never overwrites products, globals or other content —
 * it just upserts each brand by slug, so it can add a missing brand (e.g. خرسند)
 * without disturbing production data.
 *
 *   corepack pnpm payload run scripts/seed-brands.ts
 */
async function main() {
  const payload = await getPayload({ config })

  for (const b of brands) {
    const found = await payload.find({ collection: 'brands', where: { slug: { equals: b.slug } }, limit: 1, depth: 0 })
    const data = { ...b, featured: true, _status: 'published' as const }
    if (found.docs[0]) {
      await payload.update({ collection: 'brands', id: found.docs[0].id, data: data as never })
      payload.logger.info(`Updated brand: ${b.name} (${b.slug})`)
    } else {
      await payload.create({ collection: 'brands', data: data as never })
      payload.logger.info(`Created brand: ${b.name} (${b.slug})`)
    }
  }

  payload.logger.info('Brands upsert complete.')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})