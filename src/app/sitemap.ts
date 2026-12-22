import type { MetadataRoute } from 'next'
import { cleanSymbol, slugify } from '@/lib/slug'
import { getSectors, supabasePublic } from '@/lib/supabase-public'

export const revalidate = 86400

const baseUrl = 'https://app.optionxi.com'

async function getStockNames() {
  const supabase = supabasePublic()
  const names: string[] = []

  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('generated_values')
      .select('stckname')
      .order('stckname')
      .range(from, from + 999)
    if (error) throw new Error(`Sitemap stock fetch failed: ${error.message}`)

    names.push(...data.map((r) => cleanSymbol(r.stckname)))
    if (data.length < 1000) break
  }

  return [...new Set(names)]
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [stocks, sectors] = await Promise.all([getStockNames(), getSectors()])
  const lastModified = new Date()

  const entry = (path: string, priority: number) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'daily' as const,
    priority,
  })

  const staticPaths = [
    '/alerts', '/dashboard', '/heatmap', '/long-buildup', '/my-watchlist',
    '/oi-changers', '/scanners', '/screeners', '/sectors', '/short-buildup',
    '/top-gainers', '/top-losers', '/volume-changers',
  ]

  return [
    entry('', 1),
    ...staticPaths.map((p) => entry(p, 0.8)),
    ...sectors.map((s) => entry(`/sectors/${slugify(s)}`, 0.8)),
    ...['stocks', 'financials', 'alerts'].flatMap((section) =>
      stocks.map((s) => entry(`/${section}/${encodeURIComponent(s)}`, 0.9))
    ),
  ]
}