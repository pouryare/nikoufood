export type LeadType = 'representative' | 'partnership' | 'contact'

export const enquiryTypes = {
  partnership: 'quotation',
  representative: 'representation',
  contact: 'general',
} as const satisfies Record<LeadType, string>

export type EnquiryType = typeof enquiryTypes[LeadType]
