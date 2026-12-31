import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  analyticsAllowed, analyticsPageContext, chooseAnalytics, contactIntent, readAnalyticsChoice,
  refreshGa4PageContext, startDirectGa4, subscribeAnalytics, trackConfirmedLead, trackGa4,
} from '../src/lib/analytics'
import { enquiryTypes, type EnquiryType } from '../src/lib/lead-types'
import type { FormState } from '../src/lib/forms'
import { submitLeadForm } from '../src/lib/lead-submission'

const ID = 'G-T0ZVYKE9LV'

test('the three CMS lead types map to bounded enquiry categories', () => {
  assert.deepEqual(enquiryTypes, { partnership: 'quotation', representative: 'representation', contact: 'general' })
  assert.equal(contactIntent({ protocol: 'tel:', hostname: '' }), 'phone')
  assert.equal(contactIntent({ protocol: 'https:', hostname: 'wa.me' }), 'whatsapp')
  assert.equal(contactIntent({ protocol: 'https:', hostname: 'api.whatsapp.com' }), 'whatsapp')
  assert.equal(contactIntent({ protocol: 'https:', hostname: 'wa.me.example.com' }), undefined)
})

test('consent gates tag loading, successful conversions, independent clicks and revocation', () => {
  const backups = ['window', 'document', 'localStorage', 'sessionStorage'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const)
  const storage = new Map<string, string>()
  const sessionStore = new Map<string, string>()
  let sessionBlocked = false
  const tags: { src: string; id: string; async: boolean }[] = []
  let storageBlocked = false
  let reloads = 0
  const page = new URL('https://nikoufood.ir/contact?email=private%40example.com&estimate=secret#form')
  const fakeWindow = Object.assign(new EventTarget(), {
    location: Object.assign(page, { reload: () => { reloads++ } }),
    dataLayer: [] as IArguments[],
  })
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: fakeWindow },
    document: { configurable: true, value: {
      referrer: 'https://example.org/search?q=private-phone',
      createElement: () => ({ src: '', id: '', async: false }),
      head: { appendChild: (tag: typeof tags[number]) => tags.push(tag) },
    } },
    localStorage: { configurable: true, value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (storageBlocked) throw new Error('Storage blocked')
        storage.set(key, value)
      },
      removeItem: (key: string) => {
        if (storageBlocked) throw new Error('Storage blocked')
        storage.delete(key)
      },
    } },
    sessionStorage: { configurable: true, value: {
      getItem: (key: string) => sessionStore.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (sessionBlocked) throw new Error('Session storage blocked')
        sessionStore.set(key, value)
      },
      removeItem: (key: string) => { sessionStore.delete(key) },
    } },
  })
  const calls = () => fakeWindow.dataLayer.map((args) => Array.from(args))
  const events = () => calls().filter(([command]) => command === 'event')
  let changes = 0
  const unsubscribe = subscribeAnalytics(() => changes++)
  try {
    assert.equal(analyticsAllowed(), false)
    startDirectGa4(ID)
    trackConfirmedLead({ status: 'success', enquiryType: 'quotation' }, false)
    trackGa4({ name: 'phone_click' })
    assert.equal(tags.length, 0)
    assert.equal(calls().length, 0)

    chooseAnalytics('declined')
    startDirectGa4(ID)
    assert.equal(tags.length, 0)

    chooseAnalytics('allowed')
    startDirectGa4(ID)
    startDirectGa4(ID)
    assert.equal(tags.length, 1)
    assert.equal(tags[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + ID)
    assert.deepEqual(calls().find(([command]) => command === 'consent')?.[2], {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    })
    assert.deepEqual(calls().find(([command]) => command === 'config')?.[2], {
      allow_google_signals: false, allow_ad_personalization_signals: false,
    })
    assert.deepEqual(calls().find(([command]) => command === 'set')?.[1], {
      page_location: 'https://nikoufood.ir/contact', page_referrer: 'https://example.org',
    })
    page.pathname = '/products/bulk'
    refreshGa4PageContext()
    assert.deepEqual(calls().at(-1), ['set', {
      page_location: 'https://nikoufood.ir/products/bulk', page_referrer: 'https://example.org',
    }])
    page.pathname = '/contact'
    refreshGa4PageContext()

    for (const result of [{ status: 'idle' }, { status: 'error' }, { status: 'success' }] satisfies FormState[]) {
      trackConfirmedLead(result, true)
    }
    trackConfirmedLead({ status: 'success', enquiryType: 'quotation' }, false)
    trackGa4({ name: 'generate_lead', enquiryType: 'private@example.com' as EnquiryType })
    assert.equal(events().length, 0)

    for (const enquiryType of Object.values(enquiryTypes)) trackConfirmedLead({ status: 'success', enquiryType }, true)
    trackGa4({ name: 'phone_click' })
    trackGa4({ name: 'whatsapp_click' })
    const context = { send_to: ID, page_location: 'https://nikoufood.ir/contact', page_referrer: 'https://example.org' }
    assert.deepEqual(events(), [
      ['event', 'generate_lead', { ...context, enquiry_type: 'quotation' }],
      ['event', 'generate_lead', { ...context, enquiry_type: 'representation' }],
      ['event', 'generate_lead', { ...context, enquiry_type: 'general' }],
      ['event', 'phone_click', context],
      ['event', 'whatsapp_click', context],
    ])
    assert.doesNotMatch(JSON.stringify(calls()), /private|secret|estimate|email=|user_id|link_url/)

    chooseAnalytics('declined')
    assert.equal(readAnalyticsChoice(), 'declined')
    assert.equal(Reflect.get(fakeWindow, 'ga-disable-' + ID), true)
    trackGa4({ name: 'phone_click' })
    trackConfirmedLead({ status: 'success', enquiryType: 'quotation' }, true)
    startDirectGa4(ID)
    assert.equal(events().length, 5)
    assert.equal(tags.length, 1)
    assert.equal(changes, 3)

    chooseAnalytics('allowed')
    startDirectGa4(ID)
    storage.set('nikou-analytics-consent-v1', 'declined')
    fakeWindow.dispatchEvent(Object.assign(new Event('storage'), {
      key: 'nikou-analytics-consent-v1', oldValue: 'allowed', newValue: 'declined',
    }))
    assert.equal(reloads, 1)
    assert.equal(Reflect.get(fakeWindow, 'ga-disable-' + ID), true)
    trackGa4({ name: 'whatsapp_click' })
    assert.equal(events().length, 5)

    // A failed write must never allow the older granted choice to keep sending events.
    chooseAnalytics('allowed')
    startDirectGa4(ID)
    storageBlocked = true
    assert.equal(chooseAnalytics('declined'), true)
    assert.equal(sessionStore.get('nikou-analytics-denial-v1'), '1')
    assert.equal(storage.get('nikou-analytics-consent-v1'), 'allowed')
    assert.equal(analyticsAllowed(), false)
    trackGa4({ name: 'phone_click' })
    assert.equal(events().length, 5)
    assert.equal(tags.length, 1)
    // If neither storage can persist a denial, reloading would revive the older grant.
    storageBlocked = false
    chooseAnalytics('allowed')
    startDirectGa4(ID)
    storageBlocked = true
    sessionBlocked = true
    assert.equal(chooseAnalytics('declined'), false)
    assert.equal(analyticsAllowed(), false)
    trackGa4({ name: 'phone_click' })
    assert.equal(events().length, 5)
  } finally {
    unsubscribe()
    for (const [key, descriptor] of backups) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
})

test('explicit page context strips query parameters, fragments and external paths', () => {
  assert.deepEqual(analyticsPageContext(
    new URL('https://nikoufood.ir/products/bulk?phone=09123456789#private'),
    'https://nikoufood.ir/contact?email=private@example.com',
  ), { page_location: 'https://nikoufood.ir/products/bulk', page_referrer: 'https://nikoufood.ir/contact' })
  assert.deepEqual(analyticsPageContext(
    new URL('https://nikoufood.ir/articles/private%40example.com?email=x'),
    'https://example.org/private@example.com?q=secret',
  ), { page_location: 'https://nikoufood.ir/', page_referrer: 'https://example.org' })
})

test('honeypot and invalid or instant submissions never open a database context or signal a lead', async () => {
  const context = async (): Promise<never> => { throw new Error('Unexpected database access') }
  const valid = new FormData()
  valid.set('fullName', 'Test Person')
  valid.set('mobile', '09120000001')
  valid.set('startedAt', String(Date.now() - 5_000))
  valid.set('website', 'bot')
  assert.deepEqual(await submitLeadForm('partnership', valid, context), { status: 'success' })
  valid.delete('website')
  valid.set('startedAt', String(Date.now()))
  assert.equal((await submitLeadForm('partnership', valid, context)).status, 'error')
  valid.set('startedAt', String(Date.now() - 5_000))
  valid.set('mobile', 'invalid')
  assert.equal((await submitLeadForm('partnership', valid, context)).status, 'error')
})
