import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

export type Metric = 'lead' | 'phone' | 'whatsapp' | 'not-found' | 'lcp' | 'cls' | 'inp'
export async function recordSeoMetric(payload: Payload, path: string, metric: Metric, value = 1) {
  const threshold = metric === 'lcp' ? 2500 : metric === 'cls' ? 0.1 : metric === 'inp' ? 200 : Infinity
  // Keep daily sums and threshold counts. No visitor identifier or contact details are stored.
  await payload.db.drizzle.execute(sql`
    INSERT INTO seo_daily_metrics (day, path, metric, samples, total, good)
    VALUES (CURRENT_DATE, ${path}, ${metric}, 1, ${value}, ${Number(value <= threshold)})
    ON CONFLICT (day, path, metric) DO UPDATE SET
      samples = seo_daily_metrics.samples + 1,
      total = seo_daily_metrics.total + excluded.total,
      good = seo_daily_metrics.good + excluded.good
  `)
}
