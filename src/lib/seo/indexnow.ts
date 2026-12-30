import type { TaskConfig } from 'payload'
import { commercialLandings } from '../commercial-landings'
import { isLocalPage } from './paths'

export const INDEXNOW_ORIGIN = 'https://nikoufood.ir'
export const INDEXNOW_KEY = 'a31aaed8f9ab0d5dd68979e20618d00d322cd76ff3d9f41a26a898353b76649e'
export const staticPaths = ['/', '/about', '/brands', '/products', '/network', '/contact', ...commercialLandings.map(({ path }) => path)]

export function indexNowEnabled(env = process.env) {
  return env.NODE_ENV === 'production' && env.INDEXNOW_ENABLED === 'true' &&
    (env.SITE_URL || env.NEXT_PUBLIC_SITE_URL)?.replace(/\/$/, '') === INDEXNOW_ORIGIN
}

export function isPublicPath(path: string) {
  return isLocalPage(path) && (staticPaths.includes(path) || path === '/articles' ||
    /^\/(articles|brands|products)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path))
}

export async function submitIndexNow(paths: string[], request = fetch, pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))) {
  const urlList = [...new Set(paths.filter(isPublicPath))].map((path) => INDEXNOW_ORIGIN + path)
  for (let start = 0; start < urlList.length; start += 10_000) {
    const batch = urlList.slice(start, start + 10_000)
    for (let attempt = 0; ; attempt++) {
      let response: Response | undefined
      try {
        response = await request('https://api.indexnow.org/indexnow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({ host: 'nikoufood.ir', key: INDEXNOW_KEY, urlList: batch }),
          redirect: 'error',
          signal: AbortSignal.timeout(8_000),
        })
      } catch (error) {
        if (attempt === 2) throw error
      }
      if (response) {
        await response.body?.cancel()
        if (response.status === 200 || response.status === 202) break
        if (attempt === 2 || (response.status !== 429 && response.status < 500)) {
          throw new Error(`IndexNow returned HTTP ${response.status}`)
        }
      }
      await pause(2_000 * 2 ** attempt)
    }
  }
  return urlList.length
}

export const IndexNowSubmit: TaskConfig<'indexNowSubmit'> = {
  slug: 'indexNowSubmit',
  retries: 0,
  inputSchema: [{ name: 'paths', type: 'json', required: true }],
  handler: async ({ input, req }) => {
    if (!indexNowEnabled()) throw new Error('IndexNow is disabled on this server')
    const paths = Array.isArray(input.paths) ? input.paths.filter((path): path is string => typeof path === 'string') : []
    try {
      const count = await submitIndexNow(paths)
      req.payload.logger.info({ count }, 'IndexNow accepted URL changes')
      return { output: {} }
    } catch (error) {
      req.payload.logger.error({ err: error, paths }, 'IndexNow submission failed; inspect the failed Payload job')
      throw error
    }
  },
}
