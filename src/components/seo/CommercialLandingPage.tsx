import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ProductCard } from '@/components/products/ProductCard'
import { JsonLd } from '@/components/seo/JsonLd'
import { ButtonLink } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { getProducts, getSiteSettings, getUi, productPicture, related } from '@/lib/cms'
import type { CommercialLanding } from '@/lib/commercial-landings'
import { breadcrumbLd, collectionLd, serviceLd } from '@/lib/jsonld'
import { productTags } from '@/lib/product-tags'
import { pageMetadata } from '@/lib/seo'

export function commercialMetadata(page: CommercialLanding) {
  const meta = pageMetadata({ title: page.title, description: page.intro, path: page.path })
  return { ...meta, title: { absolute: page.title } }
}

export async function CommercialLandingPage({ page }: { page: CommercialLanding }) {
  const [ui, settings, candidates] = await Promise.all([
    getUi(),
    getSiteSettings(),
    page.catalog ? getProducts(page.catalog.filter) : [],
  ])
  const market = page.catalog?.market
  const products = market ? candidates.filter((product) => product.markets?.some((tag) => related(tag)?.slug === market)) : candidates
  const trail = [
    ...(page.path.startsWith('/products/') ? [{ name: 'محصولات', path: '/products' }] : []),
    ...(page.path.startsWith('/distribution/') ? [{ name: 'شبکهٔ توزیع', path: '/network' }] : []),
    { name: page.heading, path: page.path },
  ]
  const entity = { name: page.heading, description: page.intro, path: page.path }
  const schema = [breadcrumbLd([{ name: ui.common.home, path: '/' }, ...trail])]
  if (page.service) schema.push(serviceLd({ ...entity, city: page.service.city }))
  if (products.length) {
    schema.push(collectionLd({ ...entity, itemPaths: products.map((product) => `/products/${product.slug}`) }))
  }
  return (
    <>
      <JsonLd data={schema} />
      <PageHeader title={page.heading} intro={page.intro} homeLabel={ui.common.home} trail={trail} />
      <section className="wrap pb-24">
        <ButtonLink href={page.primary.href}>{page.primary.label}</ButtonLink>
        {products.length ? (
          <>
            <h2 className="text-h3 mt-12">محصولات این گروه</h2>
            <ul className="product-grid mt-6">
              {products.map((product, i) => (
                <li key={product.id} data-reveal style={{ '--i': i % 3 } as CSSProperties}>
                  <ProductCard product={{
                    slug: product.slug,
                    name: product.name,
                    brand: related(product.brand)?.name,
                    tags: productTags(product),
                    image: productPicture(product, settings).media,
                  }} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {page.sections.map(({ title, text }) => (
            <section key={title} className="panel p-6">
              <h2 className="text-h3">{title}</h2>
              <p className="mt-3 text-muted">{text}</p>
            </section>
          ))}
        </div>
        <nav aria-label="صفحه‌های مرتبط" className="mt-10 flex flex-wrap gap-3">
          {page.links.map(({ href, label }) => <Link className="chip" key={href} href={href}>{label}</Link>)}
        </nav>
      </section>
    </>
  )
}
