import { notFound } from 'next/navigation'
import { ArticleDetail } from '@/components/detail/ArticleDetail'
import { BrandDetail } from '@/components/detail/BrandDetail'
import { ProductDetail } from '@/components/detail/ProductDetail'
import { articlesEnabled, getArticle, getBrand, getProduct, related } from '@/lib/cms'
import { pageMetadata } from '@/lib/seo'

// One dynamic route for the three detail kinds that used to be three separate folders:
// /products/[slug], /brands/[slug] and /articles/[slug] now all resolve here.
// Rendered per request (the frontend layout is force-dynamic), so no build-time DB access.
type Params = Promise<{ section: string; slug: string }>

const SECTIONS = ['products', 'brands', 'articles'] as const
type Section = (typeof SECTIONS)[number]

const asSection = (value: string): Section | null => (SECTIONS.includes(value as Section) ? (value as Section) : null)

export async function generateMetadata({ params }: { params: Params }) {
  const { section: raw, slug } = await params
  const section = asSection(raw)
  if (!section) return {}
  if (section === 'products') {
    const product = await getProduct(slug)
    if (!product) return {}
    const brand = related(product.brand)?.name
    const fatType = related(product.fatType)?.name
    const category = related(product.category)
    const weight = product.variants?.length === 1 ? product.variants[0]?.weight : null
    const details = ['کره', fatType, category?.name, weight, brand].filter(Boolean).join(' ')
    const title = product.slug === 'single-serve-form-seal' && weight === '۱۰ گرمی' && fatType === 'گیاهی'
      ? 'خرید عمده کره گیاهی ۱۰ گرمی آلانیک | کره تک‌نفره رستورانی'
      : `خرید عمده ${brand && category ? details : product.name}`
    const description = `${product.shortDescription?.trim() || product.name} استعلام قیمت عمده و هماهنگی شرایط تحویل از نیکو اعتماد.`
    const meta = await pageMetadata({ title, description, path: `/products/${product.slug}`, meta: product.meta, image: product.images?.[0]?.image })
    return { ...meta, title: { absolute: typeof meta.title === 'string' ? meta.title : product.meta?.title?.trim() || title } }
  }
  if (section === 'brands') {
    const brand = await getBrand(slug)
    if (!brand) return {}
    return pageMetadata({ title: brand.name, description: brand.description || brand.tagline, path: `/brands/${brand.slug}`, meta: brand.meta, image: brand.heroImage })
  }
  if (!(await articlesEnabled())) return {}
  const article = await getArticle(slug)
  if (!article) return {}
  return pageMetadata({ title: article.title, description: article.excerpt, path: `/articles/${article.slug}`, meta: article.meta, image: article.coverImage, type: 'article' })
}

export default async function DetailPage({ params }: { params: Params }) {
  const { section: raw, slug } = await params
  const section = asSection(raw)
  if (!section) notFound()
  if (section === 'products') return <ProductDetail slug={slug} />
  if (section === 'brands') return <BrandDetail slug={slug} />
  if (!(await articlesEnabled())) notFound()
  return <ArticleDetail slug={slug} />
}