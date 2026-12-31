import { recordSeoMetric } from '@/lib/seo/metrics'
import { isLocalPage } from '@/lib/seo/paths'

import type { Payload } from 'payload'
import { toEnDigits } from '@/lib/format'
import { leadSchemas, type FormState, type LeadType } from '@/lib/forms'
import { enquiryTypes } from '@/lib/lead-types'
import { hashIp, LIMITS, notifyAdmins, savePublicLead } from '@/lib/leads'
import { SITE_URL } from '@/lib/site'

const GENERIC_ERROR = 'درخواستتان ثبت نشد. یک بار دیگر تلاش کنید.'

/**
 * One server action for every public form. Everything is validated again here:
 * the browser is never trusted, even though the form also validates for convenience.
 */
export async function submitLeadForm(type: LeadType, formData: FormData, context: () => Promise<{ payload: Payload; ip: string }>): Promise<FormState> {
  if (!Object.hasOwn(leadSchemas, type)) return { status: 'error', message: GENERIC_ERROR }
  const schema = leadSchemas[type]

  // Keep what the visitor typed so a failed submit does not wipe the form.
  const raw: Record<string, string> = {}
  for (const [key, value] of formData.entries()) if (typeof value === 'string' && !key.startsWith('$ACTION')) raw[key] = value
  const { website, startedAt, sourcePage, landingPage, ...fields } = raw

  // Spam traps: a hidden field only bots fill in, and a form that was "filled" faster than a human can.
  const elapsed = Date.now() - Number(startedAt || 0)
  if (website || !Number.isFinite(elapsed) || elapsed < LIMITS.minFillMs || elapsed > LIMITS.maxFillMs) {
    // Pretend success so bots learn nothing.
    return website ? { status: 'success' } : { status: 'error', message: 'لطفاً چند لحظه صبر کنید و دوباره ارسال کنید.', values: fields }
  }

  const parsed = schema.safeParse(fields)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? '')
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { status: 'error', fieldErrors, values: fields }
  }
  const data = parsed.data as Record<string, string>

  try {
    const { payload, ip } = await context()
    const result = await savePublicLead(payload, {
      type,
      fullName: data.fullName,
      mobile: data.mobile,
      provinceSlug: data.province,
      company: data.company || undefined,
      businessType: data.businessType || undefined,
      email: data.email || undefined,
      message: data.message || undefined,
      sourcePage: (sourcePage || '').slice(0, 200),
      ipHash: hashIp(ip),
    })

    if (result.kind === 'rate-limited') {
      return { status: 'error', message: 'تعداد درخواست‌های شما از حد مجاز گذشته است. لطفاً بعداً دوباره تلاش کنید.', values: fields }
    }
    if (result.kind === 'duplicate') return { status: 'success' }
    if (result.kind === 'invalid-province') return { status: 'error', fieldErrors: { province: 'استان انتخاب‌شده معتبر نیست.' }, values: fields }
    const { lead, provinceName } = result

    const metricPath = (landingPage || sourcePage)?.split(/[?#]/)[0] || '/contact'
    if (isLocalPage(metricPath)) {
      await recordSeoMetric(payload, metricPath, 'lead').catch((error) => payload.logger.warn({ err: error }, 'SEO metric failed'))
    }

    try {
      await notifyAdmins(
        payload,
        type,
        [
          { label: 'نام', value: data.fullName },
          { label: 'موبایل', value: toEnDigits(data.mobile) },
          { label: 'استان', value: provinceName },
          { label: 'شرکت', value: data.company ?? '' },
          { label: 'نوع کسب‌وکار', value: data.businessType ?? '' },
          { label: 'ایمیل', value: data.email ?? '' },
          { label: 'پیام', value: data.message ?? '' },
        ],
        `${SITE_URL}/admin/collections/leads/${lead.id}`,
      )
    } catch (error) {
      // The request is saved; a mail problem must not make the visitor think it failed.
      payload.logger.error({ err: error }, 'Lead saved but the notification email failed')
    }
    return { status: 'success', enquiryType: enquiryTypes[type] }
  } catch (error) {
    console.error('submitLead failed', error)
    return { status: 'error', message: GENERIC_ERROR, values: fields }
  }
}
