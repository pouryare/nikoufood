import { notFound } from 'next/navigation'
import { ArticleDetail } from '@/components/detail/ArticleDetail'
import { BrandDetail } from '@/components/detail/BrandDetail'
import { ProductDetail } from '@/components/detail/ProductDetail'
import { articlesEnabled, getArticle, getArticles, getBrand, getBrands, getProduct, getProducts, getSiteSettings } from '@/lib/cms'
import { pageMetadata } from '@/lib/seo'

// One dynamic route for the three detail kinds that used to be three separate folders:
// /products/[slug], /brands/[slug] and /articles/[slug] now all resolve here.
type Params = Promise<{ section: string; slug: string }>

const SECTIONS = ['products', 'brands', 'articles'] as const
type Section = (typeof SECTIONS)[number]

const asSection = (value: string): Section | null => (SECTIONS.includes(value as Section) ? (value as Section) : null)

export async function generateStaticParams() {
  const [products, brands, showArticles] = await Promise.all([getProducts(), getBrands(), articlesEnabled()])
  const articles = showArticles ? await getArticles(200) : []
  return [
    ...products.map((p) => ({ section: 'products', slug: p.slug })),
    ...brands.map((b) => ({ section: 'brands', slug: b.slug })),
    ...articles.map((a) => ({ section: 'articles', slug: a.slug })),
  ]
}

export async function generateMetadata({ params }: { params: Params }) {
  const { section: raw, slug } = await params
  const section = asSection(raw)
  if (!section) return {}
  if (section === 'products') {
    const [product, settings] = await Promise.all([getProduct(slug), getSiteSettings()])
    if (!product) return {}
    return pageMetadata({ title: product.name, description: product.shortDescription, path: `/products/${product.slug}`, meta: product.meta, image: product.images?.[0]?.image })
  }
  if (section === 'brands') {
    const brand = await getBrand(slug)
    if (!brand) return {}
    const { mediaOf } = await import('@/lib/cms')
    return pageMetadata({ title: brand.name, description: brand.description || brand.tagline, path: `/brands/${brand.slug}`, meta: brand.meta, image: mediaOf(brand.heroImage) })
  }
  const article = await getArticle(slug)
  if (!article) return {}
  const { mediaOf } = await import('@/lib/cms')
  return pageMetadata({ title: article.title, description: article.excerpt, path: `/articles/${article.slug}`, meta: article.meta, image: mediaOf(article.coverImage), type: 'article' })
}

export default async function DetailPage({ params }: { params: Params }) {
  const { section: raw, slug } = await params
  const section = asSection(raw)
  if (!section) notFound()
  if (section === 'products') return <ProductDetail slug={slug} />
  if (section === 'brands') return <BrandDetail slug={slug} />
  return <ArticleDetail slug={slug} />
}