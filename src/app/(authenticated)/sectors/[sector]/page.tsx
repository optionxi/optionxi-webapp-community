// app/sectors/[sector]/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cleanSymbol, slugify } from '@/lib/slug'
import { getSectors, supabasePublic } from '@/lib/supabase-public'
import { FallbackImage } from '@/components/custom/cust_fallback_image'

export const revalidate = 300

type Props = { params: Promise<{ sector: string }> }

const findSector = async (slug: string) => (await getSectors()).find((s) => slugify(s) === slug)

const pct = (v: number | null) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`)
const tone = (v: number | null) =>
  v == null || v === 0
    ? 'text-slate-500'
    : v > 0
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-rose-700 dark:text-rose-400'

const COLS =
  'grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_3rem] items-center gap-x-4'

export async function generateStaticParams() {
  return (await getSectors()).map((s) => ({ sector: slugify(s) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sector } = await params
  const name = await findSector(sector)
  if (!name) return {}
  return {
    title: `${name} Sector Stocks: Price and Performance | OptionXi`,
    description: `${name} sector stocks with latest price, 1-day, 1-week and 1-month change, and RSI.`,
    alternates: { canonical: `https://app.optionxi.com/sectors/${sector}` },
  }
}

export default async function SectorPage({ params }: Props) {
  const { sector } = await params
  const name = await findSector(sector)
  if (!name) notFound()

  const { data, error } = await supabasePublic()
    .from('stock_performance')
    .select('id, stckname, close, pcnt_1d, pcnt_1w, pcnt_1m, rsi14')
    .eq('sec', name)
    .order('pcnt_1d', { ascending: false, nullsFirst: false })
  if (error) throw new Error(error.message)

  const moves = data.flatMap((r) => (r.pcnt_1d == null ? [] : [r.pcnt_1d as number]))
  const up = moves.filter((m) => m > 0).length
  const down = moves.filter((m) => m < 0).length
  const flat = data.length - up - down
  const avg = moves.length ? moves.reduce((a, b) => a + b, 0) / moves.length : null
  const maxMove = Math.max(1, ...moves.map(Math.abs))
  const share = (n: number) => `${(n / Math.max(1, data.length)) * 100}%`

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <Link href="/sectors" className="text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-100">
        ← All sectors
      </Link>

      <header className="mt-4 mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
            {name} stocks
          </h1>
          <p className={`text-2xl font-bold tabular-nums ${tone(avg)}`}>
            {pct(avg)} <span className="text-sm font-medium text-slate-500">average today</span>
          </p>
        </div>

        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" aria-hidden>
          <div className="bg-emerald-500" style={{ width: share(up) }} />
          <div className="bg-slate-400/60" style={{ width: share(flat) }} />
          <div className="bg-rose-500" style={{ width: share(down) }} />
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {up} up, {down} down, {flat} unchanged out of {data.length}
        </p>
      </header>

      {data.length === 0 ? (
        <p className="py-12 text-center text-slate-500">No stock data for this sector yet. Check back shortly.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.02]">
          <div className={`${COLS} border-b border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-white/10`}>
            <span>Stock</span>
            <span className="text-right">Today</span>
            <span className="hidden text-right sm:block">Price</span>
            <span className="hidden text-right sm:block">1 week</span>
            <span className="hidden text-right sm:block">1 month</span>
            <span className="hidden text-right sm:block">RSI</span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {data.map((r) => {
              const symbol = cleanSymbol(r.stckname)
              const move: number = r.pcnt_1d ?? 0
              const price = `₹${Number(r.close).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

              return (
                <li key={r.id}>
                  <Link
                    href={`/stocks/${encodeURIComponent(symbol)}`}
                    className={`${COLS} group relative px-4 py-3 tabular-nums hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-500 dark:hover:bg-white/5`}
                  >
                    {/* Bar length shows today's move relative to the sector's biggest */}
                    <span
                      aria-hidden
                      className={`absolute bottom-0 left-0 h-0.5 ${move >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      style={{ width: `${(Math.abs(move) / maxMove) * 100}%` }}
                    />
                    <span className="flex min-w-0 items-center gap-3">
                      <FallbackImage
                        src={`/assets/stockimages/${encodeURIComponent(symbol)}.png`}
                        alt=""
                        width={40}
                        height={40}
                        className="shrink-0 rounded-lg"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-slate-900 group-hover:text-cyan-700 dark:text-slate-100 dark:group-hover:text-cyan-300">
                          {symbol}
                        </span>
                        <span className="block text-xs text-slate-500 sm:hidden">{price}</span>
                      </span>
                    </span>
                    <span className={`text-right text-sm font-bold ${tone(r.pcnt_1d)}`}>{pct(r.pcnt_1d)}</span>
                    <span className="hidden text-right text-sm text-slate-700 dark:text-slate-300 sm:block">{price}</span>
                    <span className={`hidden text-right text-sm sm:block ${tone(r.pcnt_1w)}`}>{pct(r.pcnt_1w)}</span>
                    <span className={`hidden text-right text-sm sm:block ${tone(r.pcnt_1m)}`}>{pct(r.pcnt_1m)}</span>
                    <span className="hidden text-right text-sm text-slate-500 sm:block">
                      {r.rsi14?.toFixed(0) ?? '—'}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </main>
  )
}