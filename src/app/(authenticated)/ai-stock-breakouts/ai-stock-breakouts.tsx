"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CircleHelp, X, TrendingDown, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { supabase } from "@/lib/supabase/client";
import { FallbackImage } from "@/components/custom/cust_fallback_image";

interface Entry {
  symbol: string;
  snapshot_time: string;
  sentiment: string | null;
  close: number | null;
  pcnt: number | null;
  sector: string | null;
}

interface Point { time: string; close: number; day: number; since: number }

interface Pick {
  symbol: string;
  name: string;
  sector: string;
  bearish: boolean;
  pickedAt: string;
  start: number;
  last: number;
  day: number;
  move: number; // raw price move since pick, %
  result: "hit" | "miss" | null; // null = only one snapshot
  points: Point[];
}

const IST = "Asia/Kolkata";
const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(new Date());
const atIST = (date: string, time: string) => new Date(`${date}T${time}+05:30`);
const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "2-digit", minute: "2-digit" });
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;
const tone = (n: number) =>
  n > 0 ? "text-emerald-600 dark:text-emerald-400" : n < 0 ? "text-rose-600 dark:text-rose-400" : "text-zinc-500";

function toPick(rows: Entry[]): Pick {
  const sorted = [...rows].sort((a, b) => Date.parse(a.snapshot_time) - Date.parse(b.snapshot_time));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const start = first.close ?? 0;
  const since = (c: number) => (start ? ((c - start) / start) * 100 : 0);
  const points = sorted
    .filter((r) => r.close != null)
    .map((r) => ({ time: clock(r.snapshot_time), close: r.close!, day: r.pcnt ?? 0, since: since(r.close!) }));
  const end = points.length ? points[points.length - 1].close : start;
  const bearish = first.sentiment?.toUpperCase() === "BEARISH";
  const move = since(end);
  return {
    symbol: first.symbol,
    name: first.symbol.replace(/^(NSE|BSE):/, "").replace(/-EQ$/, ""),
    sector: first.sector || "General",
    bearish,
    pickedAt: first.snapshot_time,
    start,
    last: end,
    day: last.pcnt ?? 0,
    move,
    result: points.length < 2 ? null : (bearish ? move <= 0 : move > 0) ? "hit" : "miss",
    points,
  };
}

/** Price path against a dashed line at the pick price. */
function Spark({ pick }: { pick: Pick }) {
  const values = pick.points.map((p) => p.close);
  if (values.length < 2) return <span className="text-xs text-zinc-400">Waiting for data</span>;
  const min = Math.min(pick.start, ...values);
  const span = Math.max(pick.start, ...values) - min || 1;
  const y = (v: number) => 30 - ((v - min) / span) * 28;
  const line = values.map((v, i) => `${(i / (values.length - 1)) * 100},${y(v)}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden
      className={`h-16 w-full ${tone(pick.bearish ? -pick.move : pick.move)}`}>
      <line x1="0" x2="100" y1={y(pick.start)} y2={y(pick.start)} stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <polygon points={`0,32 ${line} 100,32`} fill="currentColor" fillOpacity="0.1" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-zinc-200 bg-white p-2 text-xs tabular-nums shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <p className="font-semibold">{p.time} · {rupee(p.close)}</p>
      <p className={tone(p.since)}>{pct(p.since)} since pick</p>
      <p className={tone(p.day)}>{pct(p.day)} on the day</p>
    </div>
  );
}

function Row({ pick, closed }: { pick: Pick; closed: boolean }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const favour = pick.bearish ? -pick.move : pick.move;
  const status =
    pick.result === null ? "Just picked"
    : closed ? (pick.result === "hit" ? "Worked" : "Didn’t work")
    : pick.result === "hit" ? "On track" : "Off track";
  const badge =
    pick.result === null ? "bg-zinc-500/10 text-zinc-500"
    : pick.result === "hit" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
    : "bg-rose-500/15 text-rose-700 dark:text-rose-300";

  return (
    <li className={`overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition hover:border-primary`}>
      <header className="flex items-center gap-3 px-5 pt-5">
        <FallbackImage src={`/assets/stockimages/${pick.name}.png`} alt="" width={40} height={40} className="rounded-lg" />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-lg font-semibold">{pick.name}</h4>
          <p className="truncate text-xs text-muted-foreground">{pick.sector}</p>
        </div>
        <Link href={`/stocks/${pick.name}`} className="flex shrink-0 items-center text-sm font-medium text-primary hover:underline">
          Full overview <ChevronRight className="h-4 w-4" />
        </Link>
      </header>
      <button onClick={() => { setOpen(true); sheet.current?.showModal(); }} aria-haspopup="dialog"
        className="block w-full px-5 pb-5 pt-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badge}`}>{status}</span>
        <span className="mt-4 flex items-baseline justify-between gap-3">
          <span className={`text-3xl font-bold tabular-nums tracking-tight ${tone(favour)}`}>{pct(pick.move)}</span>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {pick.bearish ? <TrendingDown className="mr-1 inline h-3.5 w-3.5" /> : <TrendingUp className="mr-1 inline h-3.5 w-3.5" />}
            {pick.bearish ? "Expected to fall" : "Expected to rise"}
          </span>
        </span>
        <span className="mt-3 block"><Spark pick={pick} /></span>
        <span className="mt-3 flex justify-between text-sm tabular-nums">
          <span><span className="block text-xs text-zinc-500">Price when picked</span>{rupee(pick.start)}</span>
          <span className="text-right"><span className="block text-xs text-zinc-500">{closed ? "Last recorded price" : "Latest price"}</span>{rupee(pick.last)}</span>
        </span>
      </button>

      <dialog ref={sheet} onClose={() => setOpen(false)} aria-label={`${pick.name} details`}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mb-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-y-auto rounded-t-2xl border border-border bg-card p-0 text-card-foreground backdrop:bg-black/50 sm:m-auto sm:max-w-2xl sm:rounded-2xl">
        {open && (
          <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-3">
              <FallbackImage src={`/assets/stockimages/${pick.name}.png`} alt="" width={40} height={40} className="rounded-lg" />
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-lg font-semibold">{pick.name}</h4>
                <p className="text-xs text-muted-foreground">Picked at {clock(pick.pickedAt)}, {pick.bearish ? "expected to fall" : "expected to rise"}</p>
              </div>
              <button onClick={() => sheet.current?.close()} aria-label="Close" className="rounded-full p-2 hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <div><dt className="text-xs text-muted-foreground">When picked</dt><dd>{rupee(pick.start)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{closed ? "Last recorded" : "Latest"}</dt><dd>{rupee(pick.last)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Price change</dt><dd className={tone(favour)}>{pct(pick.move)}</dd></div>
            </dl>

            {pick.points.length > 1 ? (
              <div className="mt-4 h-56 text-muted-foreground">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={pick.points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} minTickGap={24} />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} width={56} />
                    <ReferenceLine y={pick.start} stroke="currentColor" strokeDasharray="4 4" />
                    <Tooltip content={<Tip />} />
                    <Line dataKey="close" stroke={favour >= 0 ? "#10b981" : "#f43f5e"} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-6 text-center text-sm text-muted-foreground">Not enough price updates for a chart yet.</p>
            )}

            <Link href={`/stocks/${pick.name}`} className="mt-4 flex items-center justify-center rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground">
              Full overview <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </dialog>
    </li>
  );
}

export default function AIPickedStocks() {
  const [date, setDate] = useState(todayIST);
  const [rows, setRows] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    (async () => {
      setLoading(true);
      setError(null);
      const all: Entry[] = [];
      const SIZE = 1000; // Supabase caps each response, so page through
      for (let from = 0; ; from += SIZE) {
        const { data, error } = await supabase
          .from("ai_picked_stocks")
          .select("symbol,snapshot_time,sentiment,close,pcnt,sector")
          .gte("snapshot_time", atIST(date, "09:25:00").toISOString())
          .lte("snapshot_time", atIST(date, "15:20:00").toISOString())
          .order("snapshot_time")
          .order("symbol")
          .range(from, from + SIZE - 1);
        if (stale) return;
        if (error) {
          setError(error.message);
          setRows([]);
          setLoading(false);
          return;
        }
        all.push(...((data ?? []) as Entry[]));
        if (!data || data.length < SIZE) break;
      }
      setRows(all);
      setLoading(false);
    })();
    return () => { stale = true; };
  }, [date, attempt]);

  const { groups, total, scored, hits, avg } = useMemo(() => {
    const bySymbol = new Map<string, Entry[]>();
    rows.forEach((r) => bySymbol.set(r.symbol, [...(bySymbol.get(r.symbol) ?? []), r]));
    const picks = [...bySymbol.values()].map(toPick)
      .sort((a, b) => Date.parse(b.pickedAt) - Date.parse(a.pickedAt) || b.day - a.day);
    const groups = new Map<string, Pick[]>();
    picks.forEach((p) => groups.set(clock(p.pickedAt), [...(groups.get(clock(p.pickedAt)) ?? []), p]));
    const scored = picks.filter((p) => p.result);
    return {
      groups: [...groups],
      total: picks.length,
      scored: scored.length,
      hits: scored.filter((p) => p.result === "hit").length,
      // direction-adjusted: a falling bearish pick counts as a gain
      avg: scored.reduce((s, p) => s + (p.bearish ? -p.move : p.move), 0) / (scored.length || 1),
    };
  }, [rows]);

  const closed = date < todayIST() || Date.now() >= atIST(date, "15:30:00").getTime();

  const shift = useCallback((days: number) => {
    setDate((d) => {
      const next = new Date(`${d}T12:00:00Z`);
      next.setUTCDate(next.getUTCDate() + days);
      return next.toISOString().slice(0, 10);
    });
  }, []);

  const nav = "h-9 w-9 rounded-full text-lg hover:bg-muted disabled:opacity-30";

  return (
    <section className="w-full text-zinc-900 dark:text-zinc-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="text-lg font-semibold">AI stock picks</h2>
        <div className="flex items-center">
          <button className={nav} onClick={() => shift(-1)} aria-label="Previous day"><ChevronLeft className="mx-auto h-4 w-4" /></button>
          <input type="date" value={date} max={todayIST()} aria-label="Date"
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-9 bg-transparent px-1 text-sm tabular-nums dark:[color-scheme:dark]" />
          <button className={nav} onClick={() => shift(1)} disabled={date >= todayIST()} aria-label="Next day"><ChevronRight className="mx-auto h-4 w-4" /></button>
        </div>
        <p className="w-full text-sm text-muted-foreground" aria-live="polite">
          {loading ? "Loading picks…" : error ? "Picks unavailable" : (
            <>
              Market {closed ? "closed" : "open"}
              {total > 0 && <> · {total} {total === 1 ? "pick" : "picks"}</>}
              {scored > 0 && (
                <> · {hits} of {scored} {closed ? "worked" : "on track"} · average <span className={tone(avg)}>{pct(avg)}</span></>
              )}
            </>
          )}
        </p>
      </header>

      <details className="mt-3 rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <summary className="cursor-pointer font-medium"><CircleHelp className="mr-2 inline h-4 w-4" />How to read this</summary>
        <ul className="mt-2 space-y-1">
          <li>The big percentage is how much the price moved after the AI picked the stock.</li>
          <li>“Expected to fall” picks work when the price drops or stays flat, so a minus number there is shown in green.</li>
          <li>The dashed line in each chart is the price when picked.</li>
          <li>Average result counts a correct fall as a gain. It is not your actual profit and ignores trading costs.</li>
        </ul>
      </details>

      {loading ? (
        <div className="space-y-2 pt-4 motion-safe:animate-pulse">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-md bg-zinc-100 dark:bg-zinc-900" />)}
        </div>
      ) : error ? (
        <div className="py-12 text-center text-sm">
          <p className="text-rose-600 dark:text-rose-400">Couldn’t load picks: {error}</p>
          <button onClick={() => setAttempt((a) => a + 1)} className="mt-3 underline">Retry</button>
        </div>
      ) : total === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">
          <p>No picks on this date.</p>
          {date !== todayIST() && <button onClick={() => setDate(todayIST())} className="mt-3 underline">Go to today</button>}
        </div>
      ) : (
        groups.map(([time, picks]) => (
          <div key={time} className="mt-8">
            <h3 className="mb-3 flex items-center gap-3 text-sm font-semibold">
              <span className="rounded-full bg-zinc-900 px-3 py-1 tabular-nums text-white dark:bg-white dark:text-zinc-900">Picked at {time}</span>
              <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </h3>
            <ul className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              {picks.map((p) => <Row key={`${date}-${p.symbol}`} pick={p} closed={closed} />)}
            </ul>
          </div>
        ))
      )}

      <p className="mx-auto mt-8 max-w-2xl text-center text-xs text-zinc-500">
        AI picks are for information and education only, not investment advice. Predictions can be wrong. Do your own research or consult a qualified financial advisor.
      </p>
    </section>
  );
}