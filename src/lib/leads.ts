import { createHash } from 'crypto'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import type { Lead } from '@/payload-types'
import { LEAD_STATUS, LEAD_TYPES } from '@/collections/Leads'
import { escapeHtml } from './format'
import type { LeadType } from './forms'

const typeLabel = (type: LeadType) => LEAD_TYPES.find((t) => t.value === type)?.label ?? type
const statusLabel = (s: string) => LEAD_STATUS.find((t) => t.value === s)?.label ?? s

/** One-way hash of the visitor's IP so we can rate-limit without storing the address itself. */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || process.env.PAYLOAD_SECRET || 'nikou'
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 24)
}

export const LIMITS = {
  /** Same visitor: at most this many submissions in the window. */
  perVisitor: 5,
  windowMs: 60 * 60 * 1000,
  /** Form must stay open at least this long (bots submit instantly). */
  minFillMs: 2500,
  maxFillMs: 6 * 60 * 60 * 1000,
} as const

export async function tooManySubmissions(payload: Payload, ipHash: string, req?: PayloadRequest): Promise<boolean> {
  const since = new Date(Date.now() - LIMITS.windowMs).toISOString()
  const { totalDocs } = await payload.count({
    collection: 'leads', req,
    where: { and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: since } }] },
  })
  return totalDocs >= LIMITS.perVisitor
}

/** Same person sending the same form again within a day: acknowledge, but do not create a duplicate. */
export async function isRecentDuplicate(payload: Payload, type: LeadType, mobile: string, req?: PayloadRequest): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { totalDocs } = await payload.count({
    collection: 'leads', req,
    where: { and: [{ type: { equals: type } }, { mobile: { equals: mobile } }, { createdAt: { greater_than: since } }] },
  })
  return totalDocs > 0
}

type NewPublicLead = Pick<Lead, 'type' | 'fullName' | 'mobile' | 'company' | 'businessType' | 'email' | 'message' | 'sourcePage'> & {
  ipHash: string
  provinceSlug?: string
}

type SaveLeadResult =
  | { kind: 'created'; lead: Lead; provinceName: string }
  | { kind: 'duplicate' }
  | { kind: 'rate-limited' }
  | { kind: 'invalid-province' }

/** The duplicate/rate checks and creation are serialized across app processes in PostgreSQL. */
export async function savePublicLead(payload: Payload, data: NewPublicLead): Promise<SaveLeadResult> {
  const req = await createLocalReq({}, payload)
  const transactionID = await payload.db.beginTransaction()
  if (!transactionID) throw new Error('Lead creation requires a database transaction')
  req.transactionID = transactionID
  try {
    const session = payload.db.sessions?.[transactionID]
    if (!session) throw new Error('Lead transaction is unavailable')
    const db = session.db as NonNullable<Parameters<typeof payload.db.execute>[0]['db']>
    // Keep lock order consistent and release both locks automatically on commit/rollback.
    for (const key of [`nikou:lead:ip:${data.ipHash}`, `nikou:lead:mobile:${data.type}:${data.mobile}`]) {
      await payload.db.execute({ db, sql: sql`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))` })
    }

    let result: SaveLeadResult
    if (await tooManySubmissions(payload, data.ipHash, req)) result = { kind: 'rate-limited' }
    else if (await isRecentDuplicate(payload, data.type, data.mobile, req)) result = { kind: 'duplicate' }
    else {
      const { provinceSlug, ...leadData } = data
      const province = provinceSlug ? (await payload.find({
        collection: 'provinces', where: { slug: { equals: provinceSlug } }, limit: 1, depth: 0, req,
      })).docs[0] : undefined
      if (provinceSlug && !province) result = { kind: 'invalid-province' }
      else {
        const lead = await payload.create({
          collection: 'leads', data: { ...leadData, status: 'new', province: province?.id }, req,
        })
        result = { kind: 'created', lead, provinceName: province?.name ?? '' }
      }
    }
    await payload.db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}

type LeadRow = { label: string; value: string }

export async function notifyAdmins(payload: Payload, type: LeadType, rows: LeadRow[], adminUrl: string) {
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  const to = (settings.notifyEmails || process.env.NOTIFY_EMAILS || '')
    .split(/[,،;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (to.length === 0) {
    payload.logger.warn(`New ${type} lead saved, but no notification email is set (تنظیمات سایت ← اطلاع‌رسانی).`)
    return
  }
  const title = `${typeLabel(type)} جدید`
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.9;color:#1a1f2e">
  <h2 style="margin:0 0 12px">${escapeHtml(title)}</h2>
  <table style="border-collapse:collapse;min-width:320px">
    ${rows
      .filter((r) => r.value)
      .map(
        (r) =>
          `<tr><td style="padding:6px 12px;border:1px solid #e3e6ee;background:#f6f7fb">${escapeHtml(r.label)}</td><td style="padding:6px 12px;border:1px solid #e3e6ee">${escapeHtml(r.value)}</td></tr>`,
      )
      .join('')}
  </table>
  <p style="margin-top:16px"><a href="${escapeHtml(adminUrl)}">مشاهده در پنل مدیریت</a></p>
  <p style="color:#7b8497;font-size:12px">وضعیت اولیه: ${escapeHtml(statusLabel('new'))}</p>
</div>`
  await payload.sendEmail({
    to,
    from: settings.notifyFrom || undefined,
    subject: `${title} | ${settings.brandName ?? 'نیکو اعتماد'}`,
    html,
  })
}
