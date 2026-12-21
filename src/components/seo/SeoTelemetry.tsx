'use client'

import { useEffect } from 'react'
import { useReportWebVitals } from 'next/web-vitals'

function emit(metric: string, value = 1) {
  if (typeof navigator === 'undefined') return
  const path = location.pathname.replace(/\/$/, '') || '/'
  const data = JSON.stringify({ metric, value, path, device: matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop' })
  navigator.sendBeacon('/api/seo-metric', new Blob([data], { type: 'application/json' }))
}

const sentVitals = new Set<string>()
const vital = (metric: { id: string; name: string; value: number }) => {
  if (sentVitals.has(metric.id) || !['LCP', 'CLS', 'INP'].includes(metric.name)) return
  sentVitals.add(metric.id)
  emit(metric.name.toLowerCase(), metric.value)
}

export function SeoTelemetry() {
  useReportWebVitals(vital)
  useEffect(() => {
    try {
      if (!sessionStorage.getItem('nikou-first-page')) sessionStorage.setItem('nikou-first-page', location.pathname)
    } catch { /* Storage is optional. */ }
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return
      const anchor = event.target.closest('a')
      if (anchor?.protocol === 'tel:') emit('phone')
      if (anchor && ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(anchor.hostname)) emit('whatsapp')
    }
    document.addEventListener('click', click, { capture: true })
    return () => document.removeEventListener('click', click, { capture: true })
  }, [])
  return null
}

export function seoLandingPage() {
  try { return sessionStorage.getItem('nikou-first-page') || '' } catch { return '' }
}

export function SeoMissingPage() {
  useEffect(() => { emit('not-found') }, [])
  return null
}
