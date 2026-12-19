import { CommercialLandingPage, commercialMetadata } from '@/components/seo/CommercialLandingPage'
import { serviceLandings } from '@/lib/commercial-landings'

const page = serviceLandings['agency']

export const generateMetadata = () => commercialMetadata(page)

export default function Page() {
  return <CommercialLandingPage page={page} />
}
