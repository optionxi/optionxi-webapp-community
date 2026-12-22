import Link from 'next/link'
import { getAlerts } from '@/lib/supabaseDB/supabase_alerts'
import type { AlertModel } from '@/datamodels/alerts_model'
import AlertRow from './alert-row'
import AlertFilters from './alert-filters'
import LiveRefresh from './live-refresh'
import { buildHref, type Filters, type Sentiment } from './alerts-params'

const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const TABS: [Sentiment, string][] = [['all', 'All'], ['bullish', '▲ Bullish'], ['bearish', '▼ Bearish']]

type Props = { base: string; filters: Filters; symbol?: string }

export default async function AlertsView({ base, filters, symbol }: Props) {
  const pageSize = symbol ? 10 : 20
  let alerts: AlertModel[] = []
  let count = 0
  let failed = false

  try {
    const res = await getAlerts({
      page: filters.page,
      pageSize,
      sentiment: filters.sentiment === 'all' ? undefined : filters.sentiment,
      symbol: symbol ?? filters.stock,
      // noon IST keeps the same calendar day on a UTC server
      date: filters.date ? new Date(`${filters.date}T12:00:00+05:30`) : undefined,
    })
    alerts = res.data
    count = res.count
  } catch (err) {
    console.error('Failed to fetch alerts', err)
    failed = true
  }

  const pages = Math.max(1, Math.ceil(count / pageSize))
  const groups = new Map<string, AlertModel[]>()
  for (const a of alerts) {
    const key = day.format(new Date(a.created_at))
    groups.set(key, [...(groups.get(key) ?? []), a])
  }
  const pageLink = 'rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <LiveRefresh symbol={symbol ?? filters.stock} />

      <nav aria-label="Sentiment" className="flex gap-6 border-b">
        {TABS.map(([value, label]) => (
          <Link key={value} href={buildHref(base, { ...filters, sentiment: value, page: 1 })}
            aria-current={filters.sentiment === value ? 'page' : undefined}
            className="-mb-px border-b-2 border-transparent pb-2 text-sm font-medium text-muted-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground">
            {label}
          </Link>
        ))}
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{failed ? '' : `${count} alerts`}</span>
      </nav>

      <AlertFilters key={buildHref(base, filters)} base={base} filters={filters} showStock={!symbol} />

      {failed ? (
        <p role="alert" className="rounded-lg border border-destructive p-6 text-sm">Alerts could not be loaded. Refresh the page to try again.</p>
      ) : alerts.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          No alerts match these filters. <Link href={base} className="underline">Clear filters</Link>
        </p>
      ) : (
        [...groups].map(([label, items]) => (
          <section key={label}>
            <h2 className="mb-2 text-sm font-semibold">{label}</h2>
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {items.map((a) => <li key={a.id}><AlertRow alert={a} linked={!symbol} /></li>)}
            </ul>
          </section>
        ))
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between">
          {filters.page > 1 ? <Link className={pageLink} href={buildHref(base, { ...filters, page: filters.page - 1 })}>Previous</Link> : <span />}
          <span className="text-sm tabular-nums text-muted-foreground">Page {filters.page} of {pages}</span>
          {filters.page < pages ? <Link className={pageLink} href={buildHref(base, { ...filters, page: filters.page + 1 })}>Next</Link> : <span />}
        </nav>
      )}
    </div>
  )
}