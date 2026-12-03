import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { Icon } from '@/components/ui/Icon'
import { JsonLd } from '@/components/seo/JsonLd'
import { PageHeader } from '@/components/ui/PageHeader'
import { articlesEnabled, getArticles, getListingPages, getUi, mediaOf } from '@/lib/cms'
import { formatJalali } from '@/lib/format'
import { breadcrumbLd, collectionLd } from '@/lib/jsonld'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const listing = await getListingPages()
  const header = listing.articles?.header
  return pageMetadata({ title: header?.title, description: header?.intro, path: '/articles' })
}

export default async function ArticlesPage() {
  if (!(await articlesEnabled())) notFound()
  const [listing, ui, articles] = await Promise.all([getListingPages(), getUi(), getArticles()])
  const header = listing.articles?.header

  const trail = [{ name: header?.eyebrow || header?.title || '', path: '/articles' }]

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: ui.common.home, path: '/' }, ...trail]),
          collectionLd({ name: header?.title, description: header?.intro, path: '/articles', itemPaths: articles.map((a) => `/articles/${a.slug}`) }),
        ]}
      />
      <PageHeader
        eyebrow={header?.eyebrow}
        title={header?.title ?? ''}
        intro={header?.intro}
        homeLabel={ui.common.home}
        trail={trail}
      />
      <section className="pb-24">
        <div className="wrap">
          {articles.length ? (
            <ul className="product-grid">
              {articles.map((a, i) => {
                const cover = mediaOf(a.coverImage)
                return (
                  <li key={a.id} data-reveal style={{ '--i': i % 3 } as CSSProperties}>
                    <article className="panel article-card">
                      <div className="article-card-cover">
                        {cover ? <Image src={cover.url} alt="" fill sizes="(max-width: 767px) 92vw, 30vw" style={{ objectFit: 'cover', objectPosition: cover.focal }} /> : null}
                      </div>
                      <div className="grid gap-3 p-6">
                        {a.publishedAt ? <time dateTime={a.publishedAt} className="text-small text-muted">{formatJalali(a.publishedAt)}</time> : null}
                        <h2 className="text-h3">
                          <Link href={`/articles/${a.slug}`} className="product-card-link">
                            {a.title}
                          </Link>
                        </h2>
                        {a.excerpt ? <p className="line-clamp-3 text-muted">{a.excerpt}</p> : null}
                        <span className="text-small font-bold text-gold">{ui.articles.readMore}</span>
                      </div>
                    </article>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="panel flex flex-col items-center gap-5 px-6 py-16 text-center" data-reveal>
              <span className="grid size-16 place-items-center rounded-full border border-gold/40 text-gold">
                <Icon name="leaf" size={30} />
              </span>
              <h2 className="text-h3">{ui.articles.empty}</h2>
              <p className="max-w-md text-muted">{header?.intro}</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
