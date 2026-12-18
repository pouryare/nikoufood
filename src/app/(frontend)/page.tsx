import HomePage from '@/components/home/HomePage'
import { getHomePage, getSiteSettings } from '@/lib/cms'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const [home, settings] = await Promise.all([getHomePage(), getSiteSettings()])
  // The home page keeps the site-wide title ("brand | tagline") unless the editor writes a specific one.
  const meta = pageMetadata({ path: '/', meta: home.meta, description: settings.description })
  return home.meta?.title ? { ...meta, title: { absolute: home.meta.title } } : meta
}

export default function Page() {
  return <HomePage />
}
