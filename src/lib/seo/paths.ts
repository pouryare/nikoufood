export function isLocalPage(value: string): boolean {
  return value === '/' || /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+$/.test(value) && value.length <= 160 &&
    !/^\/(?:api|admin|_next)(?:\/|$)/.test(value)
}

export function normalizePersian(value: string): string {
  return value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u0670]/g, '').replace(/[\u200c\u200d\s]+/g, ' ').trim().toLowerCase()
}

export function documentPath(collection: string, slug: string): string {
  return '/' + collection + '/' + slug
}
