import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { submitLeadForm } from '../src/lib/lead-submission'
import type { LeadType } from '../src/lib/forms'

function form(mobile: string, extra: Record<string, string> = {}) {
  const data = new FormData()
  for (const [key, value] of Object.entries({
    fullName: 'Synthetic Test Lead', mobile, startedAt: String(Date.now() - 5_000),
    sourcePage: '/contact?email=private@example.com', message: 'A test-only enquiry', ...extra,
  })) data.set(key, value)
  return data
}

async function main() {
  const database = process.env.GA4_TEST_DATABASE_URL
  if (!database) throw new Error('Set GA4_TEST_DATABASE_URL to a fresh migrated local nikou_ga4 database')
  const url = new URL(database)
  if (url.hostname !== '127.0.0.1' || url.pathname !== '/nikou_ga4') {
    throw new Error('This test requires a disposable local nikou_ga4 database')
  }
  Object.assign(process.env, {
    DATABASE_URL: database, PAYLOAD_SECRET: 'ga4-isolated-verification', NODE_ENV: 'production',
    SITE_URL: 'http://127.0.0.1', INDEXNOW_ENABLED: 'false', NOTIFY_EMAILS: '', SMTP_HOST: '',
  })
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  // Even if a notification address is somehow configured, test enquiries never send email.
  const sendEmail = payload.sendEmail
  payload.sendEmail = async () => { throw new Error('Intentional test email failure') }
  const submit = (type: LeadType, data: FormData, ip = 'test-visitor') =>
    submitLeadForm(type, data, async () => ({ payload, ip }))
  try {
    assert.equal((await payload.count({ collection: 'leads' })).totalDocs, 0, 'Use an empty test database')
    await payload.create({ collection: 'provinces', data: { name: 'Test province', slug: 'test-province', coverage: 'open' } })
    await payload.updateGlobal({ slug: 'site-settings', data: { notifyEmails: 'test@example.invalid' } })
    // A successfully committed lead is reported even if the best-effort email fails.
    assert.deepEqual(await submit('partnership', form('09120000001')), { status: 'success', enquiryType: 'quotation' })
    assert.deepEqual(await submit('representative', form('09120000002', { province: 'test-province' })), { status: 'success', enquiryType: 'representation' })
    assert.deepEqual(await submit('contact', form('09120000003')), { status: 'success', enquiryType: 'general' })
    assert.deepEqual(await submit('partnership', form('09120000001')), { status: 'success' })
    assert.deepEqual(await submit('partnership', form('09120000004', { website: 'bot' })), { status: 'success' })
    assert.equal((await submit('representative', form('09120000004', { province: 'invalid' }))).status, 'error')
    // Distinct visitors submitting the same normalized mobile/type concurrently must yield one committed lead.
    const both = await Promise.all([
      submit('partnership', form('09120000004'), 'visitor-a'),
      submit('partnership', form('۰۹۱۲ ۰۰۰۰۰۰۴'), 'visitor-b'),
    ])
    assert.equal(both.filter((result) => result.status === 'success' && result.enquiryType === 'quotation').length, 1)
    assert.equal(both.filter((result) => result.status === 'success' && !result.enquiryType).length, 1)
    assert.equal((await payload.count({ collection: 'leads' })).totalDocs, 4)
    const metrics = await payload.db.drizzle.execute(sql`SELECT samples FROM seo_daily_metrics WHERE path = '/contact' AND metric = 'lead'`)
    assert.equal(Number(metrics.rows[0]?.samples), 4)
    const create = payload.create.bind(payload)
    payload.create = (async () => { throw new Error('Intentional test creation failure') }) as typeof payload.create
    try {
      const failed = await submit('partnership', form('09120000005'), 'visitor-c')
      assert.equal(failed.status, 'error')
      assert.equal('enquiryType' in failed, false)
    } finally {
      payload.create = create
    }
    assert.equal((await payload.count({ collection: 'leads' })).totalDocs, 4)
    assert.deepEqual(await submit('partnership', form('09120000005'), 'visitor-c'), { status: 'success', enquiryType: 'quotation' })
    assert.equal((await payload.count({ collection: 'leads' })).totalDocs, 5)
    console.log('PASS: committed lead categories, email failure, honeypot, invalid province, concurrent duplicate, metric counts and transaction rollback')
  } finally {
    payload.sendEmail = sendEmail
    await payload.destroy()
  }
}

main().then(() => process.exit(0)).catch((error) => { console.error(error); process.exit(1) })
