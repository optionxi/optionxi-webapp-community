"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { atmIndex, type Chain, type Leg, type Strike } from "./chain-data";

const INDICES = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY"];
const CALL = "text-emerald-600 dark:text-emerald-400";
const PUT = "text-rose-600 dark:text-rose-400";
const MUTED = "text-zinc-500 dark:text-zinc-400";
const PANEL = "rounded-2xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800";

const compact = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e7) return `${(v / 1e7).toFixed(1)}Cr`;
  if (a >= 1e5) return `${(v / 1e5).toFixed(1)}L`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return v.toFixed(0);
};
// Fixed time zone so server and browser render the same text
const day = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const pill = (on: boolean) =>
  `shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${on
    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"}`;

type Col = [label: string, value: (l: Leg) => string];
const BASE: Col[] = [
  ["LTP", (l) => l.ltp.toFixed(2)],
  ["OI", (l) => compact(l.oi)],
  ["Volume", (l) => compact(l.volume)],
  ["IV", (l) => `${l.iv.toFixed(1)}%`],
];
const GREEKS: Col[] = [
  ["Delta", (l) => l.delta.toFixed(3)],
  ["Gamma", (l) => l.gamma.toFixed(4)],
  ["Theta", (l) => l.theta.toFixed(2)],
];

export default function OptionChain({ chain }: { chain: Chain }) {
  const { symbol, expiry, expiries, spot, strikes, error } = chain;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [greeks, setGreeks] = useState(false);
  const [budget, setBudget] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [open, setOpen] = useState<Strike | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const atmRow = useRef<HTMLTableRowElement>(null);

  const go = (s: string, e?: string) => {
    setQuery("");
    setOpen(null);
    const p = new URLSearchParams({ symbol: s, ...(e && { expiry: e }) });
    start(() => router.push(`${pathname}?${p}`, { scroll: false }));
  };

  const centre = () => {
    const el = box.current, row = atmRow.current;
    if (el && row) el.scrollTop = row.offsetTop - el.clientHeight / 2;
  };
  useEffect(centre, [symbol, expiry]);

  useEffect(() => {
    const term = query.replace(/[%_]/g, "").trim().toUpperCase();
    setResults([]);
    if (term.length < 2) return;
    let stale = false;
    const t = setTimeout(async () => {
      const { data } = await supabase.from("option_chain").select("underlying_symbol")
        .ilike("underlying_symbol", `%${term}%`).limit(1000);
      if (!stale) setResults([...new Set((data ?? []).map((d) => d.underlying_symbol as string))].slice(0, 8));
    }, 300);
    return () => { stale = true; clearTimeout(t); };
  }, [query]);

  const callOI = strikes.reduce((n, s) => n + (s.call?.oi ?? 0), 0);
  const putOI = strikes.reduce((n, s) => n + (s.put?.oi ?? 0), 0);
  const maxOI = Math.max(1, ...strikes.flatMap((s) => [s.call?.oi ?? 0, s.put?.oi ?? 0]));
  const peak = (side: "call" | "put") =>
    strikes.reduce<Strike | undefined>((a, b) => ((b[side]?.oi ?? 0) > (a?.[side]?.oi ?? 0) ? b : a), undefined)?.strike;
  const atm = strikes[atmIndex(strikes, spot)]?.strike;

  // Budget keeps the 3 calls and 3 puts whose lot cost is closest without going over
  const max = Number(budget);
  let rows = strikes;
  if (max > 0) {
    const pick = (side: "call" | "put") => strikes
      .filter((s) => s[side] && s[side]!.ltp > 0 && s[side]!.ltp * s.lotSize <= max)
      .sort((a, b) => b[side]!.ltp * b.lotSize - a[side]!.ltp * a.lotSize)
      .slice(0, 3);
    const keep = new Set([...pick("call"), ...pick("put")]);
    rows = strikes.filter((s) => keep.has(s));
  }

  const callCols = [...(greeks ? GREEKS : []), ...[...BASE].reverse()];
  const putCols = [...BASE, ...(greeks ? [...GREEKS].reverse() : [])];

  const cells = (s: Strike, side: "call" | "put", cols: Col[]) => {
    const leg = s[side];
    const itm = side === "call" ? s.strike < spot : s.strike > spot;
    return cols.map(([label, value]) => (
      <td key={side + label}
        className={`relative px-3 py-3 ${side === "call" ? "text-right" : "text-left"} ${itm ? "bg-amber-50/60 dark:bg-amber-400/5" : ""}`}>
        {label === "OI" && leg && (
          <span aria-hidden style={{ width: `${(leg.oi / maxOI) * 100}%` }}
            className={`absolute inset-y-2 rounded ${side === "call" ? "right-0 bg-emerald-500/20" : "left-0 bg-rose-500/20"}`} />
        )}
        <span className={`relative ${label === "LTP" ? `text-sm font-semibold ${side === "call" ? CALL : PUT}` : ""}`}>
          {leg ? value(leg) : "–"}
        </span>
      </td>
    ));
  };

  const stats = [
    ["Spot", spot ? `₹${spot.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "–", ""],
    ["Put/call ratio", callOI ? (putOI / callOI).toFixed(2) : "–", ""],
    ["Highest put OI (support)", peak("put") ?? "–", PUT],
    ["Highest call OI (resistance)", peak("call") ?? "–", CALL],
  ];

  return (
    <div className="space-y-4 py-4 tabular-nums text-zinc-900 dark:text-zinc-100">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-semibold tracking-tight">{symbol}</h1>
        <div className="relative w-full sm:w-72">
          <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search symbol"
            onKeyDown={(e) => e.key === "Enter" && results[0] && go(results[0])}
            placeholder="Search a symbol, e.g. RELIANCE"
            className={`${PANEL} w-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500`} />
          {results.length > 0 && (
            <ul className={`${PANEL} absolute z-30 mt-2 w-full overflow-hidden shadow-xl`}>
              {results.map((s) => (
                <li key={s}>
                  <button onClick={() => go(s)} className="w-full px-4 py-2.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">{s}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto">
        {INDICES.map((s) => <button key={s} onClick={() => go(s)} className={pill(s === symbol)}>{s}</button>)}
      </div>

      {error ? (
        <div className={`${PANEL} p-10 text-center`}>
          <p className="mb-4">{error}</p>
          <button onClick={() => start(() => router.refresh())} className={pill(true)}>Try again</button>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(([label, value, colour]) => (
              <div key={label} className={`${PANEL} p-4`}>
                <dt className={`text-xs ${MUTED}`}>{label}</dt>
                <dd className={`mt-1 text-2xl font-semibold ${colour}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex max-w-full gap-1 overflow-x-auto">
              {expiries.map((e) => <button key={e} onClick={() => go(symbol, e)} className={pill(e === expiry)}>{day(e)}</button>)}
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-1">
              <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)}
                placeholder="Budget per lot ₹" aria-label="Budget per lot"
                className={`${PANEL} w-40 px-3 py-2 text-sm`} />
              <button onClick={() => setGreeks(!greeks)} aria-pressed={greeks} className={pill(greeks)}>Greeks</button>
              <button onClick={centre} className={pill(false)}>Go to ATM</button>
              <button onClick={() => start(() => router.refresh())} className={pill(false)}>{pending ? "Loading…" : "Refresh"}</button>
            </div>
          </div>

          <div ref={box} className={`${PANEL} relative max-h-[70vh] overflow-auto transition-opacity ${pending ? "opacity-50" : ""}`}>
            <table className="w-full whitespace-nowrap text-xs" style={{ minWidth: greeks ? 980 : 640 }}>
              <thead className={`sticky top-0 z-10 bg-white dark:bg-zinc-900 ${MUTED}`}>
                <tr>
                  <th colSpan={callCols.length} className={`pt-3 ${CALL}`}>Calls</th>
                  <th />
                  <th colSpan={putCols.length} className={`pt-3 ${PUT}`}>Puts</th>
                </tr>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  {callCols.map(([l]) => <th key={l} className="px-3 py-2 text-right font-medium">{l}</th>)}
                  <th className="px-3 py-2 font-medium">Strike</th>
                  {putCols.map(([l]) => <th key={l} className="px-3 py-2 text-left font-medium">{l}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((s) => (
                  <tr key={s.strike} ref={s.strike === atm ? atmRow : undefined} onClick={() => setOpen(s)}
                    className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                    {cells(s, "call", callCols)}
                    <td className="px-3 text-center">
                      <button className={`rounded-full px-3 py-1 text-sm font-semibold ${s.strike === atm ? "bg-sky-600 text-white" : ""}`}>{s.strike}</button>
                    </td>
                    {cells(s, "put", putCols)}
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className={`p-10 text-center ${MUTED}`}>No strikes fit. Raise the budget or clear it.</p>}
          </div>
          <p className={`text-xs ${MUTED}`}>Select a row for full details. Shaded cells are in the money.</p>
        </>
      )}

      {open && (
        <div onClick={() => setOpen(null)} className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <aside role="dialog" aria-label={`Strike ${open.strike}`} onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-md overflow-y-auto bg-white p-6 dark:bg-zinc-950">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-semibold">{symbol} {open.strike}</h2>
              <button onClick={() => setOpen(null)} className={pill(false)}>Close</button>
            </div>
            <p className={`mb-4 text-sm ${MUTED}`}>{day(expiry)} expiry, lot size {open.lotSize}</p>
            <table className="w-full text-sm">
              <thead><tr><th /><th className={`text-right ${CALL}`}>Call</th><th className={`text-right ${PUT}`}>Put</th></tr></thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {([
                  ...BASE,
                  ["Change in OI", (l) => compact(l.oiChange)],
                  ["Bid / ask", (l) => `${l.bid.toFixed(1)} / ${l.ask.toFixed(1)}`],
                  ["Cost per lot", (l) => `₹${Math.round(l.ltp * open.lotSize).toLocaleString("en-IN")}`],
                  ...GREEKS,
                  ["Vega", (l) => l.vega.toFixed(4)],
                  ["Probability of profit", (l) => `${l.pop.toFixed(1)}%`],
                ] as Col[]).map(([label, value]) => (
                  <tr key={label}>
                    <th className={`py-2.5 text-left font-normal ${MUTED}`}>{label}</th>
                    <td className="text-right">{open.call ? value(open.call) : "–"}</td>
                    <td className="text-right">{open.put ? value(open.put) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </aside>
        </div>
      )}
    </div>
  );
}