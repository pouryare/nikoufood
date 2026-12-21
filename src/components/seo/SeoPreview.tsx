'use client'

import { useFormFields } from '@payloadcms/ui'

export function SeoPreview() {
  const [path, title, description, keyword, image] = useFormFields(([fields]) =>
    ['path', 'title', 'description', 'keyword', 'shareImage'].map((name) => fields[name]?.value),
  )
  return (
    <div dir="rtl" className="field-type">
      <strong>پیش‌نمایش نتیجهٔ جست‌وجو</strong>
      <div dir="ltr">nikoufood.ir{String(path || '/')}</div>
      <div style={{ fontSize: 19 }}>{String(title || 'عنوان از محتوای صفحه گرفته می‌شود')}</div>
      <p>{String(description || 'توضیحات از محتوای صفحه گرفته می‌شود')}</p>
      {keyword ? <p>عبارت هدف — {String(keyword)}</p> : null}
      <p>{image ? 'تصویر سفارشی برای اشتراک‌گذاری انتخاب شده است.' : 'برای اشتراک‌گذاری از تصویر صفحه یا تصویر پیش‌فرض استفاده می‌شود.'}</p>
    </div>
  )
}
