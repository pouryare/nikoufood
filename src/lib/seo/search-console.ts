type SearchRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }

export async function searchConsoleReport() {
  const { GSC_PROPERTY, GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REFRESH_TOKEN } = process.env
  if (!GSC_PROPERTY || !GSC_CLIENT_ID || !GSC_CLIENT_SECRET || !GSC_REFRESH_TOKEN) return null
  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: GSC_CLIENT_ID, client_secret: GSC_CLIENT_SECRET, refresh_token: GSC_REFRESH_TOKEN, grant_type: 'refresh_token' }),
    signal: AbortSignal.timeout(7000), cache: 'no-store',
  })
  if (!token.ok) throw new Error('Search Console authentication failed')
  const { access_token: bearer } = await token.json()
  const date = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
  const endpoint = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(GSC_PROPERTY) + '/searchAnalytics/query'
  async function query(dimensions: string[], start: number, end: number): Promise<SearchRow[]> {
    const response = await fetch(endpoint, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: date(start), endDate: date(end), dimensions, rowLimit: 1000, type: 'web', dataState: 'final' }),
    })
    if (!response.ok) throw new Error('Search Console query failed')
    return (await response.json()).rows ?? []
  }
  const [detail, recent, prior] = await Promise.all([
    query(['query', 'page', 'device'], 30, 3), query(['page'], 30, 3), query(['page'], 58, 31),
  ])
  const previous = new Map(prior.map((row) => [row.keys[0], row.clicks]))
  const pagesByQuery = new Map<string, Set<string>>()
  for (const row of detail.filter((row) => row.impressions >= 20)) {
    const [query, page] = row.keys
    if (!pagesByQuery.has(query)) pagesByQuery.set(query, new Set())
    pagesByQuery.get(query)?.add(page)
  }
  return {
    near: detail.filter((row) => row.impressions >= 20 && row.position >= 8 && row.position <= 20).slice(0, 15),
    lowCtr: detail.filter((row) => row.impressions >= 100 && row.ctr < 0.02).slice(0, 15),
    declining: recent.map((row) => ({ page: row.keys[0], now: row.clicks, before: previous.get(row.keys[0]) ?? 0 }))
      .filter((row) => row.before >= 10 && row.now < row.before * 0.75).sort((a, b) => (b.before - b.now) - (a.before - a.now)).slice(0, 15),
    overlap: [...pagesByQuery.entries()].filter(([, pages]) => pages.size > 1).slice(0, 15).map(([query, pages]) => ({ query, pages: [...pages] })),
  }
}
