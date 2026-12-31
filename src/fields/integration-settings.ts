import type { Field, FieldAccess } from 'payload'
import { validIntegrationId, type IntegrationId } from '../lib/integration-ids'
import { checkbox, text } from './helpers'

const adminOnly: FieldAccess = ({ req }) => req.user?.role === 'admin'

function idField(name: IntegrationId, label: string, description: string) {
  return text(name, label, {
    admin: { description },
    access: { update: adminOnly, read: adminOnly },
    validate: (value: string | null | undefined) => !value?.trim() || Boolean(validIntegrationId(name, value)) ||
      'فقط شناسه یا مقدار داخل content را وارد کنید. تگ HTML و اسکریپت را وارد نکنید.',
  })
}

export const integrationSettings: Field = {
  name: 'integrations',
  label: 'اتصال سرویس‌ها',
  type: 'group',
  access: { update: adminOnly, read: adminOnly },
  fields: [
    {
      type: 'collapsible',
      label: 'تأیید مالکیت سایت',
      fields: [
        idField('googleVerification', 'Google Search Console', 'مقدار content در تگ google-site-verification برای روش URL-prefix. برای Domain Property، رکورد TXT را در پنل DNS وارد کنید.'),
        idField('bingVerification', 'Bing Webmaster Tools', 'مقدار content در تگ msvalidate.01. پس از ذخیره، Verify را در بینگ بزنید.'),
        idField('yandexVerification', 'Yandex Webmaster', 'مقدار content در تگ yandex-verification.'),
        idField('pinterestVerification', 'Pinterest', 'مقدار content در تگ p:domain_verify برای تأیید دامنه.'),
      ],
    },
    {
      type: 'collapsible',
      label: 'آمارگیری و مدیریت تگ‌ها',
      fields: [
        checkbox('analyticsEnabled', 'فعال‌کردن آمارگیری', false, {
          access: { update: adminOnly, read: adminOnly },
          admin: { description: 'با خاموش‌کردن این گزینه، تگ‌های آمارگیری بارگیری نمی‌شوند. تگ‌های تأیید مالکیت فعال می‌مانند.' },
        }),
        checkbox('requireConsent', 'پیش از آمارگیری از بازدیدکننده اجازه بگیرید', true, {
          admin: { hidden: true },
          access: { update: adminOnly, read: adminOnly },
        }),
        idField('googleAnalytics', 'Google Analytics 4', 'شناسهٔ Measurement ID با پیشوند G-. اگر GTM فعال باشد، GA4 را در کانتینر GTM تنظیم کنید.'),
        idField('googleTagManager', 'Google Tag Manager', 'شناسهٔ کانتینر وب با پیشوند GTM-. تغییرات تگ‌ها باید در حساب GTM منتشر شوند.'),
        idField('microsoftClarity', 'Microsoft Clarity', 'شناسهٔ پروژه در بخش Setup. اگر Clarity را در GTM نصب کرده‌اید، این فیلد را خالی بگذارید.'),
      ],
    },
  ],
}
