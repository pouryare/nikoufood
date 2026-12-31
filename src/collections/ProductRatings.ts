import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { revalidateCollectionChange, revalidateCollectionDelete } from '../hooks/revalidate'

export const ProductRatings: CollectionConfig = {
  slug: 'product-ratings',
  labels: { singular: 'امتیاز محصول', plural: 'امتیازهای محصولات' },
  admin: { group: 'محصولات', useAsTitle: 'reviewer', defaultColumns: ['product', 'reviewer', 'stars', 'status'] },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  lockDocuments: false,
  hooks: { afterChange: [revalidateCollectionChange], afterDelete: [revalidateCollectionDelete] },
  fields: [
    { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
    { name: 'reviewer', label: 'نام مشتری', type: 'text', required: true, maxLength: 100 },
    { name: 'stars', label: 'امتیاز', type: 'number', required: true, min: 1, max: 5,
      validate: (value: unknown) => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5 || 'امتیاز باید عدد صحیح بین ۱ تا ۵ باشد.' },
    { name: 'comment', label: 'نظر', type: 'textarea', maxLength: 1500 },
    { name: 'status', label: 'وضعیت', type: 'select', required: true, defaultValue: 'pending', index: true,
      options: [{ label: 'در انتظار بررسی', value: 'pending' }, { label: 'تأیید شده', value: 'approved' }, { label: 'رد شده', value: 'rejected' }] },
    { name: 'ipHash', type: 'text', index: true, admin: { hidden: true } },
  ],
}
