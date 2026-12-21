import { cache } from 'react'
import { getCMS } from '../cms'
import { isLocalPage } from './paths'

export const seoSettings = cache(async (path: string) => {
  if (!isLocalPage(path)) return null
  const cms = await getCMS()
  const { docs } = await cms.find({ collection: 'seo-pages', where: { path: { equals: path } }, limit: 1, depth: 1 })
  return docs[0] ?? null
})
