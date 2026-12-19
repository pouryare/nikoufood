import type { SiteSetting } from '@/payload-types'
import { validIntegrationId } from './integration-ids'

export type AnalyticsTags = {
  googleAnalytics?: string
  googleTagManager?: string
  microsoftClarity?: string
  requireConsent: boolean
}

type Settings = SiteSetting['integrations']

export function verificationTags(settings: Settings) {
  const google = validIntegrationId('googleVerification', settings?.googleVerification)
    ?? validIntegrationId('googleVerification', process.env.GOOGLE_SITE_VERIFICATION)
  const bing = validIntegrationId('bingVerification', settings?.bingVerification)
  const yandex = validIntegrationId('yandexVerification', settings?.yandexVerification)
  const pinterest = validIntegrationId('pinterestVerification', settings?.pinterestVerification)
  return {
    ...(google ? { google } : {}),
    ...(yandex ? { yandex } : {}),
    other: {
      ...(bing ? { 'msvalidate.01': bing } : {}),
      ...(pinterest ? { 'p:domain_verify': pinterest } : {}),
    },
  }
}

export function analyticsTags(settings: Settings): AnalyticsTags | undefined {
  if (!settings?.analyticsEnabled) return undefined
  const googleTagManager = validIntegrationId('googleTagManager', settings.googleTagManager)
  const googleAnalytics = googleTagManager ? undefined : validIntegrationId('googleAnalytics', settings.googleAnalytics)
  const microsoftClarity = validIntegrationId('microsoftClarity', settings.microsoftClarity)
  if (!googleTagManager && !googleAnalytics && !microsoftClarity) return undefined
  return { googleTagManager, googleAnalytics, microsoftClarity, requireConsent: settings.requireConsent !== false }
}
