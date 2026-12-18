import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import HomePage from '@/components/home/HomePage'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function MotionPreview({ params }: { params: Promise<{ style: string }> }) {
  const { style } = await params
  if (process.env.NIKOU_MOTION_PREVIEW !== '1' || (style !== 'minimal' && style !== 'playful')) notFound()
  return <HomePage motion={style} />
}
