export function categoryPath(category?: string | null) {
  if (category === 'single-serve') return '/products/single-serve'
  if (category === 'bulk') return '/products/bulk'
  return undefined
}

/** A category-only URL has a landing page. Combined filters stay in the catalogue. */
export function catalogueHref(query: URLSearchParams) {
  if (query.size === 1) {
    const landing = categoryPath(query.get('category'))
    if (landing) return landing
  }
  return query.size ? `/products?${query}` : '/products'
}
