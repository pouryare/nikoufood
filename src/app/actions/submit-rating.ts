'use server'

import { headers } from 'next/headers'
import { getCMS } from '@/lib/cms'
import { hashIp } from '@/lib/leads'

export async function submitRating(productId: number, _previous: string, data: FormData): Promise<string> {
  const reviewer = String(data.get('reviewer') ?? '').trim()
  const comment = String(data.get('comment') ?? '').trim()
  const stars = Number(data.get('stars'))
  if (data.get('website') || data.get('consent') !== 'on' || !reviewer || reviewer.length > 100 ||
      comment.length > 1500 || !Number.isInteger(stars) || stars < 1 || stars > 5) {
    return 'لطفاً اطلاعات و امتیاز را درست وارد کنید.'
  }
  try {
    const payload = await getCMS()
    const { totalDocs: products } = await payload.count({ collection: 'products', where: { id: { equals: productId }, _status: { equals: 'published' } } })
    if (!products) return 'محصول یافت نشد.'
    const h = await headers()
    const ipHash = hashIp((h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown')
    const { totalDocs } = await payload.count({ collection: 'product-ratings', where: {
      ipHash: { equals: ipHash }, createdAt: { greater_than: new Date(Date.now() - 3600000).toISOString() },
    } })
    if (totalDocs >= 5) return 'لطفاً بعداً دوباره تلاش کنید.'
    await payload.create({ collection: 'product-ratings', data: { product: productId, reviewer, stars, comment, ipHash, status: 'pending' } })
    return 'امتیاز شما ثبت شد و پس از بررسی منتشر می‌شود.'
  } catch {
    return 'ثبت امتیاز موفق نبود. لطفاً دوباره تلاش کنید.'
  }
}
