import type { SiteSetting } from '@/payload-types'
import { mediaOf } from './cms'
import { dialable } from './format'
import { absoluteUrl, SITE_URL } from './site'

type Json = Record<string, unknown>

const clean = (obj: Json): Json => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)))

/** Who the company is, for search engines. Only facts that are filled in the CMS are included. */
export function organizationLd(settings: SiteSetting): Json {
  const logo = mediaOf(settings.logoMark)
  const address = settings.address?.trim()
  const { mapLat, mapLng } = settings
  const sameAs = [settings.instagramUrl, settings.telegramUrl, settings.baleUrl, settings.eitaaUrl].filter(Boolean)
  return clean({
    '@context': 'https://schema.org',
    '@type': address ? ['Organization', 'LocalBusiness'] : 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: settings.brandName,
    alternateName: settings.brandNameLatin,
    legalName: settings.legalName,
    description: settings.description,
    url: SITE_URL,
    logo: absoluteUrl(logo?.url ?? '/brand/nikou-mark.png'),
    email: settings.email,
    telephone: settings.phone ? dialable(settings.phone) : undefined,
    address: address ? { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'IR' } : undefined,
    geo: address && typeof mapLat === 'number' && Math.abs(mapLat) <= 90 && typeof mapLng === 'number' && Math.abs(mapLng) <= 180
      ? { '@type': 'GeoCoordinates', latitude: mapLat, longitude: mapLng }
      : undefined,
    sameAs,
  })
}

export function organizationProfileLd(input: { path: string; name: string; description?: string | null; people: Json[] }): Json {
  const url = absoluteUrl(input.path)
  return clean({
    '@context': 'https://schema.org',
    '@type': ['AboutPage', 'ProfilePage'],
    '@id': url,
    url,
    name: input.name,
    description: input.description,
    inLanguage: 'fa-IR',
    mainEntity: { '@id': `${SITE_URL}/#organization` },
    mentions: input.people,
  })
}

export function personLd(input: { name: string; role?: string | null; bio?: string | null; image?: string | null }): Json {
  return clean({
    '@type': 'Person',
    name: input.name,
    jobTitle: input.role,
    description: input.bio,
    image: input.image ? absoluteUrl(input.image) : undefined,
  })
}

export function serviceLd(input: { path: string; name?: string | null; description?: string | null; city?: string }): Json {
  const url = absoluteUrl(input.path)
  return clean({
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    url,
    name: input.name,
    description: input.description,
    provider: { '@id': `${SITE_URL}/#organization` },
    areaServed: input.city ? { '@type': 'City', name: input.city } : undefined,
  })
}

export function videoLd(input: { name: string; contentUrl: string; description?: string | null; thumbnailUrl?: string | null; uploadDate?: string | null }): Json {
  const contentUrl = absoluteUrl(input.contentUrl)
  return clean({
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': contentUrl,
    name: input.name,
    description: input.description,
    contentUrl,
    thumbnailUrl: input.thumbnailUrl ? absoluteUrl(input.thumbnailUrl) : undefined,
    uploadDate: input.uploadDate,
  })
}

export function websiteLd(settings: SiteSetting): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: settings.brandName,
    inLanguage: 'fa-IR',
    publisher: { '@id': `${SITE_URL}/#organization` },
  })
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: absoluteUrl(item.path) })),
  }
}

/** A product without price or offer: this is a corporate catalogue, not a shop. */
export function productLd(input: { name: string; description?: string | null; path: string; image?: string | null; brand?: string | null; category?: string | null; rating?: { ratingValue: number; ratingCount: number } }): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    image: input.image ? absoluteUrl(input.image) : undefined,
    category: input.category,
    aggregateRating: input.rating ? { '@type': 'AggregateRating', ...input.rating } : undefined,
    brand: input.brand ? { '@type': 'Brand', name: input.brand } : undefined,
  })
}

export function articleLd(input: { title: string; description?: string | null; path: string; image?: string | null; publishedAt?: string | null; updatedAt?: string | null; authorName?: string | null }): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    mainEntityOfPage: absoluteUrl(input.path),
    image: input.image ? absoluteUrl(input.image) : undefined,
    datePublished: input.publishedAt,
    dateModified: input.updatedAt ?? input.publishedAt,
    inLanguage: 'fa-IR',
    author: input.authorName ? { '@type': 'Person', name: input.authorName } : { '@id': `${SITE_URL}/#organization` },
    publisher: { '@id': `${SITE_URL}/#organization` },
  })
}

/** The contact / lead page: a simple ContactPage pointing at the organization. */
export function contactLd(input: { path: string; name?: string | null }): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    '@id': `${absoluteUrl(input.path)}`,
    name: input.name ?? undefined,
    url: absoluteUrl(input.path),
    mainEntity: { '@id': `${SITE_URL}/#organization` },
    inLanguage: 'fa-IR',
  })
}

/** A brand of the company, with its logo when one is uploaded. */
export function brandLd(input: { name: string; description?: string | null; path: string; logo?: string | null }): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'Brand',
    name: input.name,
    description: input.description ?? undefined,
    url: absoluteUrl(input.path),
    ...(input.logo ? { logo: absoluteUrl(input.logo) } : {}),
  })
}

/** A listing page (products / articles catalogue): a CollectionPage of items. */
export function collectionLd(input: { name?: string | null; description?: string | null; path: string; itemPaths: string[] }): Json {
  return clean({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name ?? undefined,
    description: input.description ?? undefined,
    url: absoluteUrl(input.path),
    inLanguage: 'fa-IR',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: input.itemPaths.map((path, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(path) })),
    },
  })
}

export function faqLd(items: { question: string; answer: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'fa-IR',
    mainEntity: items.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
  }
}
