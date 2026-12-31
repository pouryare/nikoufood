'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { FormState, LeadType } from '@/lib/forms'
import { submitLeadForm } from '@/lib/lead-submission'

export async function submitLead(type: LeadType, _prev: FormState, formData: FormData): Promise<FormState> {
  return submitLeadForm(type, formData, async () => {
    const payload = await getPayload({ config })
    const h = await headers()
    const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown'
    return { payload, ip }
  })
}
