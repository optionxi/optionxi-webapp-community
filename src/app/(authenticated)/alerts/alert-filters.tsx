'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { supabasePublic } from '@/lib/supabase-public'
import { buildHref, cleanSymbol, type Filters } from './alerts-params'

// Loaded once per browser session, then reused
let symbolsRequest: Promise<string[]> | null = null

async function fetchSymbols(): Promise<string[]> {
  const supabase = supabasePublic()
  const names: string[] = []

  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('generated_values')
      .select('stckname')
      .order('stckname')
      .range(from, from + 999)
    if (error) throw new Error(error.message)

    names.push(...data.map((r) => cleanSymbol(r.stckname as string)))
    if (data.length < 1000) break
  }

  return [...new Set(names)]
}

type Props = { base: string; filters: Filters; showStock: boolean }

export default function AlertFilters({ base, filters, showStock }: Props) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [query, setQuery] = useState(filters.stock ?? '')
  const [open, setOpen] = useState(false)
  const [symbols, setSymbols] = useState<string[]>([])
  const [failed, setFailed] = useState(false)

  const loadSymbols = () => {
    setFailed(false)
    symbolsRequest ??= fetchSymbols()
    symbolsRequest.then(setSymbols).catch(() => {
      symbolsRequest = null // allow a retry on the next focus
      setFailed(true)
    })
  }

  const go = (next: Partial<Filters>) =>
    start(() => router.push(buildHref(base, { ...filters, ...next, page: 1 })))

  const q = query.trim().toUpperCase()
  const matches = open && q ? symbols.filter((s) => s.includes(q)).slice(0, 8) : []
  const field = 'h-10 rounded-md border bg-background px-3 text-sm focus-visible:outline focus-visible:outline-2'

  // A real GET form, so filtering still works before JavaScript loads
  return (
    <form action={base} aria-busy={pending} className="flex flex-col gap-2 sm:flex-row aria-busy:opacity-60"
      onSubmit={(e) => { e.preventDefault(); go({ stock: showStock && q ? q : undefined }) }}>
      {filters.sentiment !== 'all' && <input type="hidden" name="filter" value={filters.sentiment} />}
      {showStock && (
        <div className="relative flex-1">
          <input name="stock" value={query} autoComplete="off" placeholder="Search a stock" aria-label="Search a stock"
            className={`${field} w-full`}
            onFocus={loadSymbols}
            onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
            onBlur={() => setOpen(false)} />
          {matches.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full rounded-md border bg-popover p-1 shadow-lg">
              {matches.map((s) => (
                <li key={s}>
                  <button type="button" className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { setQuery(s); setOpen(false); go({ stock: s }) }}>{s}</button>
                </li>
              ))}
            </ul>
          )}
          {failed && <p className="mt-1 text-xs text-rose-600">Couldn’t load stock suggestions. You can still type a symbol.</p>}
        </div>
      )}
      <input type="date" name="date" aria-label="Date" defaultValue={filters.date} className={field}
        onChange={(e) => go({ date: e.target.value || undefined })} />
      <button type="submit" className={`${field} font-medium hover:bg-muted`}>Apply</button>
      {(filters.stock || filters.date) && (
        <button type="button" className="text-sm underline"
          onClick={() => { setQuery(''); go({ stock: undefined, date: undefined }) }}>Clear</button>
      )}
    </form>
  )
}