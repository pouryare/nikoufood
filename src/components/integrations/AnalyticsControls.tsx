'use client'

import { SeoTelemetry } from '@/components/seo/SeoTelemetry'
import Script from 'next/script'
import { useState, useSyncExternalStore } from 'react'
import type { AnalyticsTags } from '@/lib/site-integrations'

const STORAGE_KEY = 'nikou-analytics-consent-v1'
const CHANGE = 'nikou:analytics-consent'
type Choice = 'allowed' | 'declined' | null
const choiceOf = (value: string | null): Choice => value === 'allowed' || value === 'declined' ? value : null
let sessionChoice: Choice = null

function readChoice(): Choice {
  try {
    return choiceOf(localStorage.getItem(STORAGE_KEY))
  } catch {
    return sessionChoice
  }
}

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return
    if (event.oldValue === 'allowed' && event.newValue !== 'allowed') {
      // A running third-party script cannot be reliably unloaded in a mounted document.
      window.location.reload()
      return
    }
    callback()
  }
  window.addEventListener(CHANGE, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE, callback)
    window.removeEventListener('storage', onStorage)
  }
}

const readServerChoice = () => 'pending' as const
const googleConsent = `
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
`

function MeasurementScripts({ googleAnalytics, googleTagManager, microsoftClarity }: AnalyticsTags) {
  return (
    <>
      {googleTagManager ? (
        <Script id="nikou-gtm" strategy="afterInteractive">{`(() => {
          ${googleConsent}
          window.dataLayer.push({'gtm.start': Date.now(), event:'gtm.js'});
          const container = document.createElement('script');
          container.async = true;
          container.src = 'https://www.googletagmanager.com/gtm.js?id=' + ${JSON.stringify(googleTagManager)};
          document.head.appendChild(container);
        })();`}</Script>
      ) : googleAnalytics ? (
        <Script id="nikou-ga4" strategy="afterInteractive">{`(() => {
          ${googleConsent}
          window.gtag('js', new Date());
          window.gtag('config', ${JSON.stringify(googleAnalytics)}, {allow_google_signals: false, allow_ad_personalization_signals: false});
          const tag = document.createElement('script');
          tag.async = true;
          tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ${JSON.stringify(googleAnalytics)};
          document.head.appendChild(tag);
        })();`}</Script>
      ) : null}
      {microsoftClarity ? (
        <Script id="nikou-clarity" strategy="afterInteractive">{`(() => {
          window.clarity = window.clarity || function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };
          window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:'granted'});
          const clarityTag = document.createElement('script');
          clarityTag.async = true;
          clarityTag.src = 'https://www.clarity.ms/tag/' + ${JSON.stringify(microsoftClarity)};
          document.head.appendChild(clarityTag);
        })();`}</Script>
      ) : null}
    </>
  )
}

export function AnalyticsControls({ tags }: { tags: AnalyticsTags }) {
  const choice = useSyncExternalStore(subscribe, readChoice, readServerChoice)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const enabled = !tags.requireConsent || choice === 'allowed'

  function choose(value: Exclude<Choice, null>) {
    sessionChoice = value
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Storage can be disabled. In that case, remember this choice only for this document.
    }
    setSettingsOpen(false)
    if (choice === 'allowed' && value === 'declined') {
      window.location.reload()
      return
    }
    window.dispatchEvent(new Event(CHANGE))
  }

  return (
    <>
      {enabled ? <><MeasurementScripts {...tags} /><SeoTelemetry /></> : null}
      {tags.requireConsent ? (
        <>
          <button type="button" className="underline underline-offset-4 hover:text-gold" onClick={() => setSettingsOpen(true)}>
            تنظیمات آمارگیری
          </button>
          {(choice === null || settingsOpen) ? (
            <section aria-label="تنظیمات آمارگیری" className="fixed inset-x-3 bottom-3 z-[65] mx-auto max-w-xl rounded-xl border border-line bg-surface p-5 text-start text-small text-ink shadow-xl sm:bottom-6">
              <h2 className="font-bold">اجازهٔ آمارگیری سایت</h2>
              <p className="mt-2 text-muted">با اجازهٔ شما، سرویس‌های آمارگیری می‌توانند بازدید و شیوهٔ استفاده از سایت را اندازه بگیرند. از همین گزینه در پابرگ می‌توانید انتخابتان را تغییر دهید.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="rounded-md border border-line px-4 py-2 hover:border-gold" onClick={() => choose('declined')}>بدون آمارگیری</button>
                <button type="button" className="rounded-md bg-gold px-4 py-2 font-bold text-bg" onClick={() => choose('allowed')}>اجازه می‌دهم</button>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </>
  )
}
