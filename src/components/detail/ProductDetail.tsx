import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { RatingForm } from '@/components/products/RatingForm'
import { getProductRatings } from '@/lib/cms'
import { NeedsCalculator } from '@/components/products/NeedsCalculator'
import { PackShowcase } from '@/components/products/PackShowcase'
import { ProductGallery } from './ProductGallery'
import { ProductCard } from '@/components/products/ProductCard'
import { JsonLd } from '@/components/seo/JsonLd'
import { ButtonLink } from '@/components/ui/Button'
import { CtaBand } from '@/components/ui/CtaBand'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { categoryPath } from '@/lib/catalog-routes'
import { toFa } from '@/lib/format'
import { calcHeading, calcProduct } from '@/lib/calculator'
import { getListingPages, getPartnershipPage, getProduct, getProducts, getSiteSettings, getUi, mediaOf, productPicture, related } from '@/lib/cms'
import { productLd } from '@/lib/jsonld'
import { productTags } from '@/lib/product-tags'

/** The product detail body, rendered by the shared [section]/[slug] route when section === 'products'. */
export async function ProductDetail({ slug }: { slug: string }) {
  const [product, settings, ui, listing] = await Promise.all([getProduct(slug), getSiteSettings(), getUi(), getListingPages()])
  if (!product) notFound()

  const ratings = await getProductRatings(product.id)
  const rating = ratings.length ? {
    ratingValue: Math.round(ratings.reduce((sum, item) => sum + item.stars, 0) / ratings.length * 100) / 100,
    ratingCount: ratings.length,
  } : undefined
  const brand = related(product.brand)
  const category = related(product.category)
  const fatType = related(product.fatType)
  const { media, standIn } = productPicture(product, settings)
  const gallery = (product.images ?? []).map((item) => mediaOf(item.image)).filter((m) => m !== null).slice(1)
  const variants = (product.variants ?? []).filter((v) => v.label)
  const features = (product.features ?? []).filter((f) => f.text)
  const specs = (product.specs ?? []).filter((s) => s.label && s.value)
  if (product.calculator?.packsPerCarton && !specs.some((spec) => spec.label.includes('کارتن'))) {
    specs.push({ label: 'تعداد بسته در کارتن', value: toFa(product.calculator.packsPerCarton) })
  }
  if (product.calculator?.packageKg && !variants.some((variant) => variant.weight)) {
    specs.push({ label: 'وزن بستهٔ فله‌ای', value: `${toFa(product.calculator.packageKg)} کیلوگرم` })
  }
  const groupPath = categoryPath(category?.slug)
  const trail = [
    { name: listing.products?.header?.eyebrow || listing.products?.header?.title || 'محصولات', path: '/products' },
    ...(groupPath && category?.name ? [{ name: category.name, path: groupPath }] : []),
    { name: product.name, path: `/products/${product.slug}` },
  ]
  const applications = (product.applications ?? []).filter((a) => a.title)
  const markets = (product.markets ?? []).map((m) => related(m)).filter((m) => m !== null)
  const others = (await getProducts({ category: category?.slug })).filter((p) => p.id !== product.id).slice(0, 3)
  const more = others.length ? others : (await getProducts()).filter((p) => p.id !== product.id).slice(0, 3)
  const cta = listing.productCta
  const quote = { label: cta?.primary?.label || 'استعلام قیمت عمده', href: `/contact?${new URLSearchParams({ product: product.slug })}#form` }
  const fills = media?.mimeType === 'image/jpeg'
  const calc = settings.needsCalculator !== false ? calcProduct(product) : null
  // The foil pack up close: only on single-serve products, and only while its switch is on.
  const packView = category?.slug === 'single-serve' && product.packView !== false
  const hasBody = product.description && (product.description as { root?: { children?: unknown[] } }).root?.children?.length

  return (
    <>
      <JsonLd
        data={[
          productLd({
            name: product.name,
            description: product.shortDescription,
            path: `/products/${product.slug}`,
            image: standIn ? undefined : media?.url,
            brand: brand?.name,
            category: category?.name,
            rating,
          }),
        ]}
      />
      <PageHeader
        eyebrow={[brand?.name, category?.name].filter(Boolean).join(' · ')}
        title={product.name}
        lead={product.editorialTitle}
        intro={product.shortDescription}
        homeLabel={ui.common.home}
        trail={trail}
      />

      <section className="pb-20">
        <div className="wrap pd-grid">
          <div className="pd-sticky">
            <div data-reveal>
              <ProductGallery images={[media, ...gallery].filter((m): m is NonNullable<typeof m> => m !== null)} name={product.name} fills={fills} standInNote={standIn && media ? 'تصویر نمونهٔ کره' : null} />
            </div>
          </div>

          <div className="grid gap-12">
            <section className="panel p-6" data-reveal>
              <h2 className="text-h3">قیمت و شرایط سفارش عمده</h2>
              <p className="my-4 text-muted">
                مقدار موردنیاز و شهر تحویل را در فرم این محصول بنویسید. واحد فروش قیمت و شرایط ارسال را با شما بررسی می‌کند.
                برای مشخصات درج‌نشده، وزن بسته، تعداد در کارتن، حداقل سفارش، شرایط نگهداری و تاریخ مصرف محموله را بپرسید.
              </p>
              <ButtonLink href={quote.href}>{quote.label}</ButtonLink>
            </section>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3" data-reveal>
              {[
                { label: ui.products.brand, value: brand?.name, href: brand ? `/products?brand=${brand.slug}` : undefined },
                { label: ui.products.category, value: category?.name, href: category ? `/products?category=${category.slug}` : undefined },
                { label: ui.products.type, value: fatType?.name, href: fatType ? `/products?type=${fatType.slug}` : undefined },
              ]
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.label}>
                    <dt className="text-small text-muted">{row.label}</dt>
                    <dd className="mt-1 text-lg font-bold">
                      {row.href ? (
                        <Link href={row.href} className="transition-colors hover:text-gold">
                          {row.value}
                        </Link>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                ))}
            </dl>

            <section className="panel p-6">
              <h2 className="text-h3">امتیاز مشتریان</h2>
              {rating ? <p className="mt-3 font-bold">{toFa(rating.ratingValue)} از ۵ ★ ({toFa(rating.ratingCount)} امتیاز)</p> : <p className="mt-3 text-muted">هنوز امتیازی منتشر نشده است.</p>}
              <ul className="grid gap-3 mt-4">
                {ratings.map((item) => <li key={item.id}><strong>{item.reviewer}</strong> · {toFa(item.stars)} از ۵{item.comment && <p>{item.comment}</p>}</li>)}
              </ul>
              <RatingForm productId={product.id} />
            </section>

            {variants.length ? (
              <div data-reveal>
                <h2 className="text-h3">{ui.products.variants}</h2>
                <ul className="pd-variants mt-5">
                  {variants.map((v) => (
                    <li key={v.id ?? v.label}>
                      <strong>{v.label}</strong>
                      <small>{[v.weight, v.packaging].filter(Boolean).join(' · ')}</small>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {features.length ? (
              <div data-reveal>
                <h2 className="text-h3">{ui.products.features}</h2>
                <ul className="pd-list mt-5">
                  {features.map((f) => (
                    <li key={f.id ?? f.text}>{f.text}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {specs.length ? (
              <div data-reveal>
                <h2 className="text-h3">{ui.products.specs}</h2>
                <table className="pd-specs mt-3">
                  <tbody>
                    {specs.map((s) => (
                      <tr key={s.id ?? s.label}>
                        <th scope="row">{s.label}</th>
                        <td>{s.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {applications.length ? (
              <div data-reveal>
                <h2 className="text-h3">{ui.products.applications}</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {applications.map((a) => (
                    <li key={a.id ?? a.title} className="panel p-5">
                      <strong>{a.title}</strong>
                      {a.description ? <p className="mt-1 text-small text-muted">{a.description}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {markets.length ? (
              <div data-reveal>
                <h2 className="text-h3">{ui.products.markets}</h2>
                <ul className="filter-chips mt-5">
                  {markets.map((m) => (
                    <li key={m.id} className="chip">
                      {m.name}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {hasBody ? (
              <div className="prose-nk" data-reveal>
                <RichText data={product.description as never} />
              </div>
            ) : null}

            {brand ? (
              <div data-reveal>
                <ButtonLink href={`/products?brand=${brand.slug}`} variant="outline" icon="arrowLeft">
                  {ui.products.viewBrand}: {brand.name}
                </ButtonLink>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {packView ? (
        <section className="pb-20">
          <div className="wrap" data-reveal>
            <PackShowcase labels={ui.toys} />
          </div>
        </section>
      ) : null}

      {calc ? (
        <section className="pb-20">
          <div className="wrap">
            <SectionHeading {...calcHeading((await getPartnershipPage()).calculator)} />
            <div className="mt-10" data-reveal>
              <NeedsCalculator products={[calc]} labels={ui.calculator} sendTo="/contact" />
            </div>
          </div>
        </section>
      ) : null}

      {more.length ? (
        <section className="pb-24">
          <div className="wrap">
            <h2 className="text-h2" data-reveal>
              {ui.products.related}
            </h2>
            <ul className="product-grid mt-10">
              {more.map((p, i) => (
                <li key={p.id} data-reveal style={{ '--i': i } as CSSProperties}>
                  <ProductCard
                    product={{
                      slug: p.slug,
                      name: p.name,
                      brand: related(p.brand)?.name,
                      tags: productTags(p),
                      image: productPicture(p, settings).media,
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaBand title={cta?.title} text={cta?.text} actions={[quote, cta?.secondary]} />
    </>
  )
}