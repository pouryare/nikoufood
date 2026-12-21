import type { Metadata } from 'next'
import { mediaOf } from './cms'
import { absoluteUrl } from './site'
import { seoSettings } from './seo/settings'
import { socialCardFor } from './social-cards'

type SeoGroup = { title?: string | null; description?: string | null; image?: unknown } | null | undefined

type Input = {
  /** Fallback title when the editor left the SEO title empty. */
  title?: string | null
  description?: string | null
  /** Path of the page, e.g. /products/butter-5kg (used for the canonical address). */
  path: string
  /** The «سئو» group filled in the CMS. */
  meta?: SeoGroup
  image?: unknown
  type?: 'website' | 'article'
  noIndex?: boolean
}

const trim = (value: string | null | undefined, max: number) => {
  const text = (value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** Builds the <head> tags of a page: CMS values first, sensible fallbacks after. */
export async function pageMetadata({ title, description, path, meta, image, type = 'website', noIndex }: Input): Promise<Metadata> {
  const settings = await seoSettings(path)
  const canonical = absoluteUrl(settings?.canonical || path)
  const finalTitle = trim(settings?.title || meta?.title || title, 70) || undefined
  const finalDescription = trim(settings?.description || meta?.description || description, 170) || undefined
  const card = socialCardFor(path)
  const socialTitle = trim(settings?.title || meta?.title || title || card.title, 70)
  const socialDescription = trim(settings?.description || meta?.description || description || card.description, 170)
  const shareImage = mediaOf(settings?.shareImage) ?? mediaOf(meta?.image) ?? (card.isLanding ? null : mediaOf(image))
  const images = shareImage ? [{ url: absoluteUrl(shareImage.url), width: shareImage.width, height: shareImage.height, alt: shareImage.alt || socialTitle }]
    : [{ url: absoluteUrl(card.image), width: 1200, height: 630, alt: card.title }]

  return {
    // Left out (not set to undefined) when empty, so the site-wide title and description still apply.
    ...(finalTitle ? { title: finalTitle } : {}),
    ...(finalDescription ? { description: finalDescription } : {}),
    alternates: { canonical },
    openGraph: { type, title: socialTitle, description: socialDescription, url: canonical, siteName: 'نیکو اعتماد', locale: 'fa_IR', images },
    twitter: { card: 'summary_large_image', title: socialTitle, description: socialDescription, images },
    ...(noIndex || settings?.noIndex ? { robots: { index: false, follow: true } } : {}),
  }
}
