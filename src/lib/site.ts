const PRODUCTION_URL = 'https://nikoufood.ir'

/** The URL set on the running server takes precedence over the build-time public option. */
function siteOrigin() {
  for (const value of [process.env.SITE_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue
    try {
      const url = new URL(value)
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue
      const loopback = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname.toLowerCase())
      if (process.env.NODE_ENV === 'production' && loopback) continue
      return url.origin
    } catch {
      // An invalid setting must not break public pages or be emitted in metadata.
    }
  }
  return process.env.NODE_ENV === 'production' ? PRODUCTION_URL : 'http://localhost:3000'
}

export const SITE_URL = siteOrigin()

export const absoluteUrl = (path = '/') => new URL(path, SITE_URL).href
