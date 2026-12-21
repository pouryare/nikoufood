import { parse, type DefaultTreeAdapterTypes } from 'parse5'
import type { CollectionAfterChangeHook, Payload, PayloadRequest, TaskConfig } from 'payload'
import { absoluteUrl, SITE_URL } from '../site'
import { documentPath, isLocalPage, normalizePersian } from './paths'

type Node = DefaultTreeAdapterTypes.Node
type Element = DefaultTreeAdapterTypes.Element

function elements(node: Node): Element[] {
  const children = 'childNodes' in node ? node.childNodes.flatMap(elements) : []
  return 'tagName' in node ? [node, ...children] : children
}
const attr = (node: Element | undefined, name: string) => node?.attrs.find((item) => item.name === name)?.value
function text(node: Node): string {
  if (node.nodeName === '#text' && 'value' in node) return node.value
  return 'childNodes' in node ? node.childNodes.map(text).join('') : ''
}
const fetchPage = (path: string) => fetch(absoluteUrl(path), {
  cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(8000),
  headers: { 'User-Agent': 'NikouSEOAudit/1.0' },
})

export async function queuePageAudit(payload: Payload, path: string, req?: PayloadRequest) {
  if (!isLocalPage(path) || process.env.NODE_ENV === 'test') return
  try {
    await payload.jobs.queue({ task: 'seoPageAudit', input: { path }, waitUntil: new Date(Date.now() + 180_000), req })
  } catch (error) {
    payload.logger.error({ err: error, path }, 'Could not queue SEO audit')
  }
}

export const auditPublishedDocument: CollectionAfterChangeHook = async ({ doc, previousDoc, collection, req }) => {
  if (doc._status === 'published' && doc.slug && !req.context.skipSeoAudit) {
    const destination = documentPath(collection.slug, doc.slug)
    if (previousDoc?._status === 'published' && previousDoc.slug && previousDoc.slug !== doc.slug) {
      const source = documentPath(collection.slug, previousDoc.slug)
      try {
        const rules = (await req.payload.find({
          collection: 'seo-redirects', where: { or: [{ from: { equals: source } }, { to: { equals: source } }] },
          pagination: false, depth: 0, req,
        })).docs
        for (const rule of rules.filter((item) => item.to === source)) {
          await req.payload.update({ collection: 'seo-redirects', id: rule.id, data: { to: destination }, req })
        }
        if (!rules.some((item) => item.from === source)) {
          await req.payload.create({ collection: 'seo-redirects', data: { from: source, to: destination }, req })
        }
      } catch (error) {
        req.payload.logger.error({ err: error, source, destination }, 'Automatic 301 could not be created')
      }
    }
    await queuePageAudit(req.payload, destination, req)
  }
  return doc
}

export async function auditPage(payload: Payload, path: string) {
  if (!isLocalPage(path)) throw new Error('Invalid audit path')
  const settings = (await payload.find({ collection: 'seo-pages', where: { path: { equals: path } }, limit: 1, depth: 0 })).docs[0]
  const response = await fetchPage(path)
  const warnings: string[] = []
  const errors: string[] = []
  const result = { status: response.status, errors, warnings, title: '', description: '', schema: [] as string[] }
  if (!response.ok) errors.push('صفحه در دسترس نیست (' + response.status + ')')
  if (!response.ok) await response.body?.cancel()
  if (response.ok) {
    const nodes = elements(parse(await response.text()))
    const tags = (tag: string) => nodes.filter((node) => node.tagName === tag)
    const meta = (name: string) => tags('meta').find((node) => attr(node, 'name') === name)
    const robots = [attr(meta('robots'), 'content'), response.headers.get('x-robots-tag')].join(' ')
    const noIndex = /\bnoindex\b/i.test(robots)
    if (noIndex !== Boolean(settings?.noIndex)) errors.push('وضعیت noindex با تنظیمات صفحه متفاوت است')
    const canonical = tags('link').find((node) => attr(node, 'rel') === 'canonical')
    if (!canonical || attr(canonical, 'href') !== absoluteUrl(settings?.canonical || path)) errors.push('آدرس canonical صحیح نیست')
    const sitemap = await fetchPage('/sitemap.xml')
    if (!sitemap.ok) errors.push('نقشهٔ سایت در دسترس نیست')
    else if ((await sitemap.text()).includes('<loc>' + absoluteUrl(path) + '</loc>') !== (!noIndex && (!settings?.canonical || settings.canonical === path))) {
      errors.push('حضور صفحه در نقشهٔ سایت با وضعیت ایندکس هماهنگ نیست')
    }
    const title = tags('title')[0]
    result.title = title ? text(title).trim() : ''
    const description = meta('description')
    result.description = description ? attr(description, 'content') ?? '' : ''
    const headings = tags('h1')
    if (headings.length !== 1) warnings.push('تعداد عنوان اصلی H1 باید یک باشد')
    if (!result.title || !result.description) warnings.push('عنوان گوگل یا توضیحات متا خالی است')
    if (settings?.keyword && !normalizePersian(result.title + ' ' + headings.map(text).join(' ')).includes(normalizePersian(settings.keyword))) {
      warnings.push('عبارت هدف در عنوان یا H1 دیده نمی‌شود')
    }
    const main = tags('main')[0]
    const content = main ? elements(main) : nodes
    const images = content.filter((node) => node.tagName === 'img')
    if (images.some((node) => attr(node, 'alt') === undefined)) warnings.push('تصویر بدون ویژگی متن جایگزین وجود دارد')
    if (images.some((node) => !attr(node, 'width') && !/position:\s*absolute/.test(attr(node, 'style') || ''))) warnings.push('ابعاد بعضی تصویرها پیش از بارگیری مشخص نیست')
    for (const image of images.slice(0, 5)) {
      const src = attr(image, 'src')
      if (!src) continue
      const url = new URL(src, SITE_URL)
      if (url.origin !== SITE_URL || !/^\/api\/media\/file\//.test(url.pathname)) continue
      try {
        const imageResponse = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(3000) })
        if (imageResponse.status === 404) errors.push('فایل تصویر پیدا نشد: ' + url.pathname)
        if (Number(imageResponse.headers.get('content-length')) > 300_000) warnings.push('فایل تصویر بیش از ۳۰۰ کیلوبایت است: ' + url.pathname)
      } catch { warnings.push('بررسی اندازهٔ فایل تصویر ممکن نبود') }
    }
    const visible = normalizePersian(content.filter((node) => ['h2', 'h3', 'p', 'li'].includes(node.tagName)).map(text).join(' '))
    const schemas: Record<string, unknown>[] = []
    for (const script of tags('script').filter((node) => attr(node, 'type') === 'application/ld+json')) {
      try {
        const value = JSON.parse(text(script))
        schemas.push(...(Array.isArray(value) ? value : value['@graph'] ?? [value]))
      } catch { errors.push('ساختار JSON-LD نامعتبر است') }
    }
    result.schema = schemas.flatMap((item) => [item['@type']].flat()).filter((item): item is string => typeof item === 'string')
    if (path.startsWith('/articles/')) {
      for (const type of ['Article', 'FAQPage']) if (!result.schema.includes(type)) errors.push('اسکیمای ' + type + ' وجود ندارد')
      const article = content.find((node) => node.tagName === 'article')
      const opening = article && elements(article).find((node) => node.tagName === 'p')
      if (!opening || text(opening).trim().split(/\s+/).length > 110) warnings.push('پاسخ اول مقاله را کوتاه و مستقیم بنویسید')
      if (!settings?.sources?.length && !content.some((node) => node.tagName === 'a' && /^https:\/\//.test(attr(node, 'href') || '') && !attr(node, 'href')?.startsWith(SITE_URL))) warnings.push('منبع قابل بررسی برای مقاله ثبت نشده است')
      const articleText = article ? normalizePersian(text(article)) : ''
      if (/\p{N}/u.test(articleText) && !/(گرم|کیلو|عدد|بسته|پرس|تومان|ریال|درصد)/.test(articleText)) warnings.push('واحد اندازه‌گیری مثال‌های عددی را روشن کنید')
      if (/(محاسبه|فرمول|برآورد)/.test(result.title) && !/(فرض|مثال|نمونه)/.test(articleText)) warnings.push('فرض‌ها و یک مثال قابل بررسی به محاسبه اضافه کنید')
      if (!settings?.reviewerName || !settings?.reviewedAt) warnings.push('بازبین تخصصی و تاریخ بازبینی را ثبت کنید')
    }
    for (const schema of schemas.filter((item) => item['@type'] === 'FAQPage')) {
      const questions = schema.mainEntity as { name?: string; acceptedAnswer?: { text?: string } }[] | undefined
      if (!questions?.length || questions.some((item) => !item.name || !item.acceptedAnswer?.text ||
          !visible.includes(normalizePersian(item.name)) || !visible.includes(normalizePersian(item.acceptedAnswer.text)))) {
        errors.push('پرسش یا پاسخ اسکیما در محتوای قابل مشاهده پیدا نشد')
      }
    }
    const links = [...new Set(content.flatMap((node) => {
      if (node.tagName !== 'a') return []
      try {
        const url = new URL(attr(node, 'href') ?? '', absoluteUrl(path))
        return url.origin === SITE_URL && isLocalPage(url.pathname) && url.pathname !== path ? [url.pathname] : []
      } catch { return [] }
    }))].sort((a, b) => Number(b.startsWith('/articles/')) - Number(a.startsWith('/articles/'))).slice(0, 24)
    for (let start = 0; start < links.length; start += 4) {
      await Promise.all(links.slice(start, start + 4).map(async (link) => {
        try {
          const check = await fetchPage(link)
          await check.body?.cancel()
          if (check.status >= 400) warnings.push('پیوند داخلی در دسترس نیست: ' + link)
        } catch { warnings.push('بررسی پیوند ممکن نبود: ' + link) }
      }))
    }
  }
  const prior = (await payload.find({ collection: 'seo-audits', where: { path: { equals: path } }, limit: 1, depth: 0 })).docs[0]
  const data = { path, health: errors.length ? 'خطا' : warnings.length ? 'نیازمند بازبینی' : 'سالم', result }
  if (prior) await payload.update({ collection: 'seo-audits', id: prior.id, data })
  else await payload.create({ collection: 'seo-audits', data })
  if (errors.length) payload.logger.warn({ path, errors }, 'SEO publication audit found errors')
  return result
}

export const SeoPageAudit: TaskConfig<'seoPageAudit'> = {
  slug: 'seoPageAudit',
  retries: 2,
  inputSchema: [{ name: 'path', type: 'text', required: true }],
  handler: async ({ input, req }) => {
    await auditPage(req.payload, input.path)
    return { output: {} }
  },
}
