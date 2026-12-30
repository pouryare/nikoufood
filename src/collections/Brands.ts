import type { CollectionConfig } from 'payload'
import { isStaff, publishedOrStaff } from '../access'
import { checkbox, image, orderField, richText, slugField, text, textarea } from '../fields/helpers'
import { indexNowBeforeChange, indexNowAfterChange, indexNowBeforeDelete, indexNowAfterDelete } from '../lib/seo/indexnow-hooks'
import { auditPublishedDocument } from '../lib/seo/audit'
import { revalidateCollectionChange, revalidateCollectionDelete } from '../hooks/revalidate'

export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: { singular: 'برند', plural: 'برندها' },
  admin: { group: 'محصولات', useAsTitle: 'name', defaultColumns: ['name', 'slug', '_status', 'updatedAt'] },
  access: { read: publishedOrStaff, create: isStaff, update: isStaff, delete: isStaff },
  versions: { drafts: { autosave: false } },
  hooks: {
    beforeChange: [indexNowBeforeChange], beforeDelete: [indexNowBeforeDelete],
    afterChange: [revalidateCollectionChange, auditPublishedDocument, indexNowAfterChange],
    afterDelete: [revalidateCollectionDelete, indexNowAfterDelete],
  },
  defaultSort: 'order',
  fields: [
    text('name', 'نام برند', { required: true }),
    slugField(),
    orderField,
    text('tagline', 'شعار کوتاه برند'),
    text('editorialTitle', 'تیتر صفحهٔ برند'),
    text('productsTitle', 'تیتر محصولات برند'),
    text('singleServeCaption', 'زیرعنوان محصول تک‌نفره'),
    text('bulkCaption', 'زیرعنوان محصول فله‌ای'),
    text('purchaseTitle', 'تیتر دعوت به خرید'),
    textarea('description', 'توضیح کوتاه'),
    richText('story', 'داستان و توضیح کامل برند'),
    image('logo', 'لوگو'),
    image('heroImage', 'تصویر شاخص برند'),
    {
      type: 'row',
      fields: [
        text('brandColor', 'رنگ اصلی برند', { admin: { description: 'کد رنگ مثل #C8963E (اختیاری)', width: '50%' } }),
        checkbox('featured', 'نمایش در صفحه اصلی', true, { admin: { width: '50%' } }),
      ],
    },
  ],
}
