import { CommercialLandingPage, commercialMetadata } from '@/components/seo/CommercialLandingPage'
import { industryLandings } from '@/lib/commercial-landings'

const page = industryLandings['catering']

export const generateMetadata = () => commercialMetadata(page)

export default function Page() {
  return <CommercialLandingPage page={page} />
}
