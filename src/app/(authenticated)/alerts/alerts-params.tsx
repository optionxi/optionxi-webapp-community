export type Sentiment = 'all' | 'bullish' | 'bearish'
export type SearchParams = Promise<Record<string, string | string[] | undefined>>
export type Filters = { sentiment: Sentiment; page: number; stock?: string; date?: string }

/** "NSE:BAJAJ-AUTO-EQ" -> "BAJAJ-AUTO" */
export const cleanSymbol = (s: string) => s.replace(/^NSE:/, '').replace(/-(EQ|BE)$/, '')

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined)
  const filter = one('filter')
  const date = one('date')
  const stock = one('stock')?.trim().toUpperCase()
  return {
    sentiment: filter === 'bullish' || filter === 'bearish' ? filter : 'all',
    page: Math.max(1, Math.floor(Number(one('page'))) || 1),
    stock: stock ? cleanSymbol(stock) : undefined,
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : undefined,
  }
}

export function buildHref(base: string, f: Filters) {
  const q = new URLSearchParams()
  if (f.sentiment !== 'all') q.set('filter', f.sentiment)
  if (f.stock) q.set('stock', f.stock)
  if (f.date) q.set('date', f.date)
  if (f.page > 1) q.set('page', String(f.page))
  return q.size ? `${base}?${q}` : base
}