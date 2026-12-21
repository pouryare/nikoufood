import { getCMS } from '../cms'

export async function redirectTarget(path: string): Promise<string | null> {
  const cms = await getCMS()
  const { docs } = await cms.find({ collection: 'seo-redirects', where: { from: { equals: path } }, limit: 1, depth: 0 })
  return docs[0]?.to ?? null
}
