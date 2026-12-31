import { enquiryTypes, type EnquiryType } from './lead-types'
import type { FormState } from './forms'
import { validIntegrationId } from './integration-ids'
import { isLocalPage } from './seo/paths'

const STORAGE_KEY = 'nikou-analytics-consent-v1'
const SESSION_DENIAL_KEY = 'nikou-analytics-denial-v1'
const CHANGE = 'nikou:analytics-consent'
type Choice = 'allowed' | 'declined' | null
const choiceOf = (value: string | null): Choice => value === 'allowed' || value === 'declined' ? value : null
let sessionChoice: Choice = null
let useSessionChoice = false

type AnalyticsWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}
let configuredId: string | undefined
let activeId: string | undefined

export function readAnalyticsChoice(): Choice {
  if (useSessionChoice) return sessionChoice
  try {
    if (sessionStorage.getItem(SESSION_DENIAL_KEY) === '1') return 'declined'
  } catch { /* Session storage may also be disabled. */ }
  try {
    return choiceOf(localStorage.getItem(STORAGE_KEY))
  } catch {
    return sessionChoice
  }
}

export function analyticsAllowed() {
  return readAnalyticsChoice() === 'allowed'
}

export function stopDirectGa4() {
  if (configuredId) Object.assign(window, { [`ga-disable-${configuredId}`]: true })
  activeId = undefined
}

export function chooseAnalytics(value: Exclude<Choice, null>) {
  sessionChoice = value
  let safeToReload = false
  try {
    localStorage.setItem(STORAGE_KEY, value)
    useSessionChoice = false
    safeToReload = true
  } catch {
    useSessionChoice = true
  }

  if (value === 'declined') {
    stopDirectGa4()
    if (!safeToReload) {
      // If the old grant cannot be overwritten, ensure a reload cannot revive it.
      try {
        sessionStorage.setItem(SESSION_DENIAL_KEY, '1')
        safeToReload = true
      } catch { /* Keep the denial in this document if both stores are unavailable. */ }
      try {
        localStorage.removeItem(STORAGE_KEY)
        safeToReload = true
      } catch { /* The session denial still takes precedence over a stale local grant. */ }
    }
  } else {
    try {
      sessionStorage.removeItem(SESSION_DENIAL_KEY)
    } catch {
      useSessionChoice = true
    }
  }
  window.dispatchEvent(new Event(CHANGE))
  return safeToReload
}

export function subscribeAnalytics(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return
    useSessionChoice = false
    sessionChoice = choiceOf(event.newValue)
    if (!analyticsAllowed() && (activeId || event.oldValue === 'allowed')) {
      stopDirectGa4()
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

// GA4 defaults to the browser URL and referrer. Explicitly omit query strings,
// fragments, unrecognized paths and external referrer paths from our requests.
export function analyticsPageContext(location: Pick<Location, 'origin' | 'pathname'>, referrer: string) {
  const safePath = (path: string) => {
    const normalized = path.replace(/\/$/, '') || '/'
    return isLocalPage(normalized) && !/\d{7,}/.test(normalized) ? normalized : '/'
  }
  let pageReferrer = ''
  try {
    const url = new URL(referrer)
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
      pageReferrer = url.origin === location.origin ? url.origin + safePath(url.pathname) : url.origin
    }
  } catch { /* No referrer is valid. */ }
  return { page_location: location.origin + safePath(location.pathname), page_referrer: pageReferrer }
}

export function startDirectGa4(measurementId: string) {
  if (!analyticsAllowed() || !validIntegrationId('googleAnalytics', measurementId)) return
  const win = window as AnalyticsWindow
  // A loaded tag is scoped to this document. Do not inject a second one.
  if (configuredId && configuredId !== measurementId) return
  activeId = measurementId
  Object.assign(win, { [`ga-disable-${measurementId}`]: false })
  if (configuredId) return
  configuredId = measurementId
  win.dataLayer ||= []
  // Keep Google's standard arguments-object command format for the tag queue.
  // eslint-disable-next-line prefer-rest-params
  win.gtag ||= function () { win.dataLayer!.push(arguments) }
  win.gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  })
  win.gtag('js', new Date())
  // Use global page context so later navigation updates are not overridden by the initial config.
  win.gtag('set', analyticsPageContext(window.location, document.referrer))
  win.gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  const tag = document.createElement('script')
  tag.id = 'nikou-ga4'
  tag.async = true
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
  document.head.appendChild(tag)
}

export function refreshGa4PageContext() {
  if (activeId && analyticsAllowed()) {
    try {
      (window as AnalyticsWindow).gtag?.('set', analyticsPageContext(window.location, document.referrer))
    } catch { /* An unavailable tag must not affect navigation. */ }
  }
}

type Ga4Event =
  | { name: 'generate_lead'; enquiryType: EnquiryType }
  | { name: 'phone_click' | 'whatsapp_click' }

/** Only the direct, consented GA4 tag may receive these three bounded events. */
export function trackGa4(event: Ga4Event) {
  if (!activeId || !analyticsAllowed()) return
  const gtag = (window as AnalyticsWindow).gtag
  if (!gtag) return
  const context = { send_to: activeId, ...analyticsPageContext(window.location, document.referrer) }
  try {
    if (event.name === 'generate_lead') {
      if (Object.values(enquiryTypes).includes(event.enquiryType)) {
        gtag('event', event.name, { ...context, enquiry_type: event.enquiryType })
      }
    } else if (event.name === 'phone_click' || event.name === 'whatsapp_click') {
      gtag('event', event.name, context)
    }
  } catch { /* Analytics must never interrupt a successful form or contact click. */ }
}

export function trackConfirmedLead(result: FormState, consentAtSubmission: boolean) {
  if (consentAtSubmission && result.status === 'success' && result.enquiryType) {
    trackGa4({ name: 'generate_lead', enquiryType: result.enquiryType })
  }
}

export function contactIntent(anchor: Pick<HTMLAnchorElement, 'protocol' | 'hostname'>) {
  if (anchor.protocol === 'tel:') return 'phone'
  if (['http:', 'https:'].includes(anchor.protocol) && ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(anchor.hostname)) return 'whatsapp'
}
