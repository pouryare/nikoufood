export const INTEGRATION_PATTERNS = {
  googleVerification: /^[A-Za-z0-9_-]{1,512}$/,
  bingVerification: /^[A-Za-z0-9_-]{1,512}$/,
  yandexVerification: /^[A-Za-z0-9_-]{1,512}$/,
  pinterestVerification: /^[A-Za-z0-9_-]{1,512}$/,
  googleAnalytics: /^G-[A-Z0-9]{4,24}$/,
  googleTagManager: /^GTM-[A-Z0-9]{4,20}$/,
  microsoftClarity: /^[a-z0-9]{3,32}$/,
} as const

export type IntegrationId = keyof typeof INTEGRATION_PATTERNS

export function validIntegrationId(name: IntegrationId, value: unknown) {
  const candidate = typeof value === 'string' ? value.trim() : ''
  return INTEGRATION_PATTERNS[name].test(candidate) ? candidate : undefined
}
