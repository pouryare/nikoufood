'use client'

import { useEffect, useState } from 'react'

type Metric = { path: string; metric: string; samples: number; average: number; good: number }
type Audit = { id: number; path: string; health: string; result?: { errors: string[]; warnings: string[] } }
type SearchRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }
type Search = {
  near: SearchRow[]; lowCtr: SearchRow[];
  declining: { page: string; now: number; before: number }[];
  overlap: { query: string; pages: string[] }[];
}
type Report = {
  audits: Audit[]; metrics: Metric[]; search: Search | { error: string } | null
  duplicates: [string, string[]][]; keywords: [string, string[]][]; clusters: [string, string[]][]; overdue: string[]
}

const labels: Record<string, string> = { lead: 'فرم موفق', phone: 'کلیک تماس', whatsapp: 'کلیک واتس‌اپ', 'not-found': 'بازدید ۴۰۴', lcp: 'LCP', cls: 'CLS', inp: 'INP' }
const f = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 3 })

function VisitCounts({ metrics }: { metrics: Metric[] }) {
  return <table><thead><tr><th>مسیر</th><th>رویداد</th><th>تعداد</th><th>میانگین موبایل</th><th>درصد نمونه‌های خوب</th></tr></thead><tbody>
    {metrics.map((row) => {
      const vital = ['lcp', 'cls', 'inp'].includes(row.metric)
      return <tr key={row.path + row.metric}><td dir="ltr">{row.path}</td><td>{labels[row.metric]}</td><td>{f.format(row.samples)}</td>
        <td>{vital ? f.format(row.average) + (row.metric === 'cls' ? '' : ' میلی‌ثانیه') : '—'}</td>
        <td>{vital ? f.format(row.good) + '٪' : '—'}</td></tr>
    })}
  </tbody></table>
}

function SearchRows({ rows }: { rows: SearchRow[] }) {
  if (!rows.length) return <p>موردی در بازهٔ گزارش ثبت نشده است.</p>
  return <ul>{rows.map((row) => <li key={row.keys.join('|')}>{row.keys[0]} — <a href={row.keys[1]}>{row.keys[1]}</a> — {row.keys[2]} — {f.format(row.impressions)} نمایش، رتبهٔ میانگین {f.format(row.position)}، نرخ کلیک {f.format(row.ctr * 100)}٪</li>)}</ul>
}

export function SeoOverview() {
  const [report, setReport] = useState<Report>()
  const [message, setMessage] = useState('')
  const [path, setPath] = useState('/')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/seo-pages/overview', { signal: controller.signal }).then((response) => {
      if (!response.ok) throw new Error()
      return response.json()
    }).then(setReport).catch(() => { if (!controller.signal.aborted) setMessage('دریافت گزارش سئو ممکن نبود.') })
    return () => controller.abort()
  }, [])
  async function queue(event: React.FormEvent) {
    event.preventDefault()
    setMessage('در حال ثبت…')
    const response = await fetch('/api/seo-pages/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path }) }).catch(() => null)
    setMessage(response?.ok ? 'بازبینی در صف ثبت شد. نتیجه را در بخش بازبینی‌های سئو ببینید.' : 'ثبت بازبینی ممکن نبود. مسیر صفحه را بررسی کنید.')
  }
  return <section dir="rtl" style={{ marginBlockEnd: 24 }}>
    <h2>گزارش سئو و سلامت انتشار</h2>
    <form onSubmit={queue}>
      <label>مسیر برای بازبینی <input dir="ltr" value={path} onChange={(event) => setPath(event.target.value)} required /></label>
      <button type="submit">بازبینی صفحه</button>
    </form>
    {message && <p role="status">{message}</p>}
    {!report && !message && <p>در حال دریافت گزارش…</p>}
    {report && <>
      <details><summary>عنوان تکراری، عبارت مشترک و موعد بازبینی</summary>
        {([['عنوان‌های تکراری', report.duplicates], ['عبارت‌های هدف مشترک', report.keywords], ['خوشه با بیش از یک صفحهٔ هدف', report.clusters]] as const).map(([label, entries]) =>
          <div key={label}><h3>{label}</h3><ul>{entries.map(([key, paths]) => <li key={key}>{key} — {paths.join('، ')}</li>)}</ul></div>
        )}
        <h3>موعد بازبینی گذشته</h3><p>{report.overdue.join('، ') || 'موردی ثبت نشده است.'}</p>
      </details>
      <details><summary>نتیجهٔ بازبینی صفحات</summary>
        {report.audits.map((audit) => <details key={audit.id}><summary>{audit.path} — {audit.health}</summary>
          <ul>{[...(audit.result?.errors ?? []), ...(audit.result?.warnings ?? [])].map((warning, i) => <li key={i}>{warning}</li>)}</ul></details>)}
      </details>
      <details><summary>تماس، استعلام، ۴۰۴ و عملکرد موبایل در ۳۰ روز</summary><VisitCounts metrics={report.metrics} /></details>
      <details><summary>فرصت‌های Search Console</summary>
        {!report.search ? <p>تنظیمات اتصال Search Console روی سرور وارد نشده است.</p> :
          'error' in report.search ? <p>{report.search.error}</p> : <>
            <h3>نمایش زیاد و کلیک کم</h3><SearchRows rows={report.search.lowCtr} />
            <h3>نزدیک صفحهٔ اول</h3><SearchRows rows={report.search.near} />
            <h3>افت کلیک نسبت به دورهٔ مشابه</h3>
            <ul>{report.search.declining.map((row) => <li key={row.page}><a href={row.page}>{row.page}</a> — {f.format(row.before)} ← {f.format(row.now)}</li>)}</ul>
            <h3>چند صفحه برای یک عبارت</h3>
            <ul>{report.search.overlap.map((row) => <li key={row.query}>{row.query} — {row.pages.join('، ')}</li>)}</ul>
          </>}
      </details>
    </>}
  </section>
}
