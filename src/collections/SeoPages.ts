import type { CollectionConfig, TextField } from 'payload'
import { isAdmin, isStaff, nobody } from '../access'
import { image, text, textarea } from '../fields/helpers'
import { isLocalPage } from '../lib/seo/paths'
import { indexNowBeforeChange, indexNowAfterChange, indexNowBeforeDelete, indexNowAfterDelete } from '../lib/seo/indexnow-hooks'
import { queuePageAudit } from '../lib/seo/audit'
import { seoOverview } from '../lib/seo/report'
import { revalidateCollectionChange, revalidateCollectionDelete } from '../hooks/revalidate'

const pathField = (name: string, label: string, required = false): TextField => ({
  type: 'text', name, label, required,
  validate: (value: string | null | undefined) => !value || isLocalPage(value) || 'مسیر داخلی مانند /products را وارد کنید.',
})

export const SeoPages: CollectionConfig = {
  slug: 'seo-pages',
  labels: { singular: 'تنظیمات سئوی صفحه', plural: 'سئوی صفحات' },
  admin: {
    group: 'سئو', useAsTitle: 'path',
    defaultColumns: ['path', 'keyword', 'noIndex', 'reviewDueAt'],
    components: { beforeList: ['/components/seo/SeoOverview#SeoOverview'] },
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isAdmin },
  endpoints: [
    { path: '/overview', method: 'get', handler: seoOverview },
    { path: '/audit', method: 'post', handler: async (req) => {
      if (!(await isStaff({ req }))) return new Response(null, { status: 403 })
      const body = await req.json?.()
      if (typeof body?.path !== 'string' || !isLocalPage(body.path)) return new Response(null, { status: 400 })
      await req.payload.jobs.queue({ task: 'seoPageAudit', input: { path: body.path }, req })
      return new Response(null, { status: 202 })
    } },
  ],
  hooks: {
    beforeChange: [indexNowBeforeChange], beforeDelete: [indexNowBeforeDelete],
    afterChange: [revalidateCollectionChange, async ({ doc, req }) => {
      await queuePageAudit(req.payload, doc.path, req)
      return doc
    }, indexNowAfterChange],
    afterDelete: [revalidateCollectionDelete, indexNowAfterDelete],
  },
  fields: [
    { ...pathField('path', 'مسیر صفحه', true), unique: true },
    text('keyword', 'عبارت هدف'),
    text('cluster', 'خوشهٔ جست‌وجو', { index: true }),
    { type: 'checkbox', name: 'primaryTarget', label: 'صفحهٔ اصلی خوشه' },
    text('title', 'عنوان گوگل'),
    textarea('description', 'توضیحات متا'),
    image('shareImage', 'تصویر اشتراک‌گذاری'),
    { type: 'ui', name: 'preview', admin: { components: { Field: '/components/seo/SeoPreview#SeoPreview' } } },
    pathField('canonical', 'آدرس اصلی'),
    { type: 'checkbox', name: 'noIndex', label: 'عدم ایندکس' },
    { type: 'array', name: 'faq', label: 'پرسش‌های متداول صفحه', admin: { description: 'پرسش‌ها در صفحه نمایش داده می‌شوند. پرسش‌های مقاله را در بخش «پرسش‌های متداول» متن مقاله وارد کنید.' }, fields: [
      text('question', 'پرسش', { required: true }), textarea('answer', 'پاسخ', { required: true }),
    ] },
    text('authorName', 'نویسنده'), text('reviewerName', 'بازبین تخصصی'),
    { type: 'date', name: 'reviewedAt', label: 'آخرین بازبینی' },
    { type: 'date', name: 'reviewDueAt', label: 'موعد بازبینی' },
    { type: 'array', name: 'sources', label: 'منابع بررسی‌شده', fields: [
      text('label', 'عنوان منبع', { required: true }),
      { type: 'text', name: 'url', label: 'پیوند منبع', required: true, validate: (value: string | null | undefined) => {
        try { return new URL(value ?? '').protocol === 'https:' || 'نشانی HTTPS لازم است.' } catch { return 'نشانی معتبر لازم است.' }
      } },
    ] },
    { type: 'array', name: 'relatedPages', label: 'صفحات پیشنهادی مرتبط', fields: [
      pathField('path', 'مسیر', true), text('label', 'عنوان پیوند', { required: true }),
    ] },
  ],
}

export const SeoRedirects: CollectionConfig = {
  slug: 'seo-redirects',
  labels: { singular: 'ریدایرکت ۳۰۱', plural: 'ریدایرکت‌های ۳۰۱' },
  admin: { group: 'سئو', useAsTitle: 'from', defaultColumns: ['from', 'to'] },
  access: { read: isStaff, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: {
    beforeChange: [async ({ data, originalDoc, req }) => {
      const from = data.from ?? originalDoc?.from
      const to = data.to ?? originalDoc?.to
      const rules = (await req.payload.find({ collection: 'seo-redirects', pagination: false, depth: 0, req })).docs
      const other = rules.filter((rule) => rule.id !== originalDoc?.id)
      if (from === to || other.some((rule) => rule.from === to || rule.to === from)) {
        throw new Error('مقصد باید صفحهٔ نهایی باشد. ابتدا ریدایرکت‌های وابسته را اصلاح کنید.')
      }
      return data
    }, indexNowBeforeChange],
    beforeDelete: [indexNowBeforeDelete],
    afterChange: [indexNowAfterChange],
    afterDelete: [indexNowAfterDelete],
  },
  fields: [{ ...pathField('from', 'مسیر قبلی', true), unique: true }, pathField('to', 'مسیر جدید', true)],
}

export const SeoAudits: CollectionConfig = {
  slug: 'seo-audits',
  labels: { singular: 'بازبینی سئو', plural: 'بازبینی‌های سئو' },
  admin: { group: 'سئو', useAsTitle: 'path', defaultColumns: ['path', 'health', 'updatedAt'] },
  access: { read: isStaff, create: nobody, update: nobody, delete: isAdmin },
  fields: [
    { ...pathField('path', 'مسیر', true), unique: true },
    text('health', 'نتیجه'),
    { type: 'json', name: 'result', label: 'مشکلات و اندازه‌گیری‌ها', admin: { readOnly: true } },
  ],
}
