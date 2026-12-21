import { getCMS } from '@/lib/cms'
import { isLocalPage } from '@/lib/seo/paths'
import { recordSeoMetric } from '@/lib/seo/metrics'
import { SITE_URL } from '@/lib/site'

const metrics = { phone: 1, whatsapp: 1, 'not-found': 1, lcp: 120_000, cls: 20, inp: 120_000 } as const

export async function POST(request: Request) {
  if (request.headers.get('origin') !== SITE_URL || request.headers.get('sec-fetch-site') === 'cross-site') {
    return new Response(null, { status: 403 })
  }
  const size = Number(request.headers.get('content-length'))
  if (!size || size > 500) return new Response(null, { status: 400 })
  try {
    const { path, metric, value, device } = await request.json()
    if (typeof path !== 'string' || !isLocalPage(path) || typeof metric !== 'string' || !Object.hasOwn(metrics, metric) ||
        typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > metrics[metric as keyof typeof metrics]) {
      return new Response(null, { status: 400 })
    }
    const name = metric as keyof typeof metrics
    const payload = await getCMS()
    if (name === 'not-found') {
      const redirect = await payload.count({ collection: 'seo-redirects', where: { from: { equals: path } } })
      if (redirect.totalDocs) return new Response(null, { status: 204 })
    }
    if ((name === 'lcp' || name === 'cls' || name === 'inp') && device !== 'mobile') return new Response(null, { status: 204 })
    await recordSeoMetric(payload, path, name, name === 'phone' || name === 'whatsapp' || name === 'not-found' ? 1 : value)
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 400 })
  }
}
