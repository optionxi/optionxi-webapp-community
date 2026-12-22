import Link from 'next/link'
import { FallbackImage } from '@/components/custom/cust_fallback_image'
import type { AlertModel } from '@/datamodels/alerts_model'

const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })

export default function AlertRow({ alert, linked }: { alert: AlertModel; linked: boolean }) {
  const s = alert.sentiment?.toLowerCase()
  const mark = s === 'bullish' ? '▲' : s === 'bearish' ? '▼' : '●'
  const tone = s === 'bullish' ? 'text-emerald-600 dark:text-emerald-400' : s === 'bearish' ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground'
  const pct = alert.pcnt
  const pctTone = pct == null || pct === 0 ? 'text-muted-foreground' : pct > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
  const name = alert.symbol || 'Market'

  const body = (
    <article className="flex items-center gap-3 px-3 py-4 sm:gap-4 sm:px-5">
      <time dateTime={new Date(alert.created_at).toISOString()} className="hidden w-20 shrink-0 text-sm tabular-nums text-muted-foreground sm:block">
        {time.format(new Date(alert.created_at))}
      </time>
      <FallbackImage src={`/assets/stockimages/${alert.symbol ?? 'default'}.png`} alt="" width={40} height={40} className="shrink-0 rounded-full border" />
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-2 font-semibold">
          <span className="truncate">{name}</span>
          <span className={`text-xs font-medium capitalize ${tone}`}>{mark} {s ?? 'neutral'}</span>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{alert.description}</p>
        <p className="text-xs text-muted-foreground sm:hidden">{time.format(new Date(alert.created_at))}</p>
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p className="text-lg font-semibold leading-tight">{alert.close != null ? `₹${alert.close.toFixed(2)}` : '--'}</p>
        <p className={`text-sm font-medium ${pctTone}`}>{pct != null ? `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%` : '--'}</p>
      </div>
    </article>
  )

  return linked && alert.symbol ? (
    <Link href={`/alerts/${encodeURIComponent(alert.symbol)}`} className="block hover:bg-muted/60 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2">
      {body}
    </Link>
  ) : body
}