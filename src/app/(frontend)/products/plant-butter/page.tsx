import { CommercialLandingPage, commercialMetadata } from '@/components/seo/CommercialLandingPage'
import { catalogLandings } from '@/lib/commercial-landings'

const page = catalogLandings['plant-butter']

export const generateMetadata = () => commercialMetadata(page)

export default function Page() {
  return <CommercialLandingPage page={page} />
}
