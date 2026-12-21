import Link from 'next/link'
import { headers } from 'next/headers'
import { faqLd } from '@/lib/jsonld'
import { articlesEnabled, getArticle, getBrand, getProduct, getCMS } from '@/lib/cms'
import { seoSettings } from '@/lib/seo/settings'
import { JsonLd } from './JsonLd'

async function visibleLink(path: string) {
  if (path.startsWith('/articles/')) return await articlesEnabled() && Boolean(await getArticle(path.slice(10)))
  if (path.startsWith('/brands/')) return Boolean(await getBrand(path.slice(8)))
  if (path.startsWith('/products/') && !['bulk', 'single-serve', 'plant-butter'].includes(path.slice(10))) {
    return Boolean(await getProduct(path.slice(10)))
  }
  return true
}

export async function SeoPageExtras() {
  const path = (await headers()).get('x-nikou-page')
  if (!path) return null
  const settings = await seoSettings(path)
  if (!settings) return null
  const faq = path.startsWith('/articles/') ? [] : (settings.faq ?? []).filter((item) => item.question.trim() && item.answer.trim())
  const related = new Map((settings.relatedPages ?? []).filter((item) => item.path !== path).map((item) => [item.path, item.label]))
  if (settings.cluster && related.size < 5) {
    const cms = await getCMS()
    const { docs } = await cms.find({
      collection: 'seo-pages', depth: 0, limit: 8,
      where: { and: [{ cluster: { equals: settings.cluster } }, { path: { not_equals: path } }, { noIndex: { not_equals: true } }] },
    })
    for (const item of docs) if (!related.has(item.path) && (item.title || item.keyword)) related.set(item.path, item.title || item.keyword || '')
  }
  const links = (await Promise.all([...related].slice(0, 8).map(async ([href, label]) => await visibleLink(href) ? { href, label } : null))).filter((item) => item !== null)
  if (!faq.length && !links.length && !settings.authorName && !settings.reviewerName && !settings.sources?.length && !settings.reviewedAt) return null
  return (
    <aside className="wrap prose-nk pb-20">
      {faq.length ? <>
        <JsonLd data={[faqLd(faq)]} />
        <h2>پرسش‌های متداول</h2>
        {faq.map(({ question, answer }) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
      </> : null}
      {settings.authorName && <p>نویسنده — {settings.authorName}</p>}
      {settings.reviewerName && <p>بازبین — {settings.reviewerName}</p>}
      {settings.reviewedAt && <p>آخرین بازبینی — {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long', timeZone: 'Asia/Tehran' }).format(new Date(settings.reviewedAt))}</p>}
      {settings.sources?.length ? <><h2>منابع</h2><ul>{settings.sources.map((source) => <li key={source.url}><a href={source.url}>{source.label}</a></li>)}</ul></> : null}
      {links.length ? <><h2>صفحات مرتبط</h2><ul>{links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></> : null}
    </aside>
  )
}
