import { sql } from '@payloadcms/db-postgres'
import type { PayloadHandler } from 'payload'
import { isStaff } from '../../access'
import { normalizePersian } from './paths'
import { searchConsoleReport } from './search-console'

export const seoOverview: PayloadHandler = async (req) => {
  if (!(await isStaff({ req }))) return new Response(null, { status: 403 })
  const now = new Date().toISOString()
  const [settings, audits, metrics, search] = await Promise.all([
    req.payload.find({ collection: 'seo-pages', depth: 0, pagination: false, req }),
    req.payload.find({ collection: 'seo-audits', depth: 0, limit: 50, sort: '-updatedAt', req }),
    req.payload.db.drizzle.execute(sql`
      SELECT path, metric, sum(samples)::int AS samples,
        round((sum(total) / sum(samples))::numeric, 3)::float AS average,
        round(sum(good) * 100.0 / sum(samples), 1)::float AS good
      FROM seo_daily_metrics WHERE day >= CURRENT_DATE - 29
      GROUP BY path, metric ORDER BY sum(samples) DESC LIMIT 300
    `),
    searchConsoleReport().catch(() => ({ error: 'اتصال Search Console یا دسترسی به دامنه را بررسی کنید.' })),
  ])
  const documents = settings.docs
  const groups = (selector: (doc: (typeof documents)[number]) => string | null | undefined) => {
    const index = new Map<string, string[]>()
    for (const doc of documents) {
      const value = normalizePersian(selector(doc) || '')
      if (value) index.set(value, [...(index.get(value) ?? []), doc.path])
    }
    return [...index].filter(([, paths]) => paths.length > 1)
  }
  const tracked = new Set(documents.map((doc) => doc.path))
  const auditTitles = new Map<string, string[]>()
  for (const audit of audits.docs) {
    if (tracked.has(audit.path) && documents.find((doc) => doc.path === audit.path)?.title) continue
    const title = (audit.result as { title?: string } | null)?.title
    if (title) auditTitles.set(normalizePersian(title), [...(auditTitles.get(normalizePersian(title)) ?? []), audit.path])
  }
  for (const doc of documents) if (doc.title) {
    const title = normalizePersian(doc.title)
    auditTitles.set(title, [...(auditTitles.get(title) ?? []), doc.path])
  }
  return Response.json({
    audits: audits.docs,
    metrics: metrics.rows,
    search,
    duplicates: [...auditTitles].filter(([, paths]) => paths.length > 1),
    keywords: groups((doc) => doc.keyword),
    clusters: groups((doc) => doc.primaryTarget ? doc.cluster : null),
    overdue: documents.filter((doc) => doc.reviewDueAt && doc.reviewDueAt < now).map((doc) => doc.path),
  }, { headers: { 'Cache-Control': 'no-store' } })
}
