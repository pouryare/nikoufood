import { NextResponse, type NextRequest } from 'next/server'
import { isLocalPage } from './lib/seo/paths'

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/$/, '') || '/'
  const headers = new Headers(request.headers)
  headers.set('x-nikou-page', path)
  if ((request.method === 'GET' || request.method === 'HEAD') && isLocalPage(path)) {
    try {
      const { redirectTarget } = await import('./lib/seo/redirects')
      const target = await redirectTarget(path)
      if (target && target !== path && isLocalPage(target)) {
        const destination = request.nextUrl.clone()
        destination.pathname = target
        destination.search = ''
        return NextResponse.redirect(destination, 301)
      }
    } catch (error) {
      console.error('CMS redirect lookup failed', error)
    }
  }
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/((?!api/|admin(?:/|$)|_next/|.*\\.[^/]+$).*)'] }
