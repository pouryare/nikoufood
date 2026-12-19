import type { MetadataRoute } from 'next'
import { absoluteUrl } from '@/lib/site'

// Resolve the public origin on the deployed server, never from a build-time prerender.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
