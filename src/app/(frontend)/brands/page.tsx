import { BrandsSection } from '@/components/home/BrandsSection'
import { getListingPages } from '@/lib/cms'
import { pageMetadata } from '@/lib/seo'

export function generateMetadata() {
  return pageMetadata({ title: 'برندهای نیکو', path: '/brands' })
}

export default async function BrandsPage() {
  const listing = await getListingPages()
  const header = listing.brands?.header
  return <BrandsSection head={{ eyebrow: header?.eyebrow, title: header?.title, text: header?.intro }} showAll />
}
