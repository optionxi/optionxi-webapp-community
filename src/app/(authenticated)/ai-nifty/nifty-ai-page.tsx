import {
  Activity, AlertTriangle, BarChart3, Brain, CandlestickChart, CheckCircle2, ExternalLink, Eye, Gauge,
  Layers, Lightbulb, Link2, ListChecks, ShieldCheck, Target, TrendingDown, TrendingUp, Users, Zap,
} from "lucide-react";

type Obj = Record<string, any>;
type Candle = { open: number; high: number; low: number; close: number };
type Line = { label: string; price: number; up: boolean };

const UP = "text-emerald-600 dark:text-emerald-400";
const DOWN = "text-red-600 dark:text-red-400";
const WARN = "text-amber-600 dark:text-amber-400";
const num = (n: unknown, d = 2) =>
  Number(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const signed = (n: unknown) => `${Number(n ?? 0) >= 0 ? "+" : ""}${Number(n ?? 0).toFixed(2)}`;
const tone = (s = "") => (/bull|up|long|strong/i.test(s) ? UP : /bear|down|short|avoid/i.test(s) ? DOWN : WARN);

/* Candles with the levels that matter drawn on them */
function Chart({ candles, lines = [], height = 280 }: { candles: Candle[]; lines?: Line[]; height?: number }) {
  const c = candles.slice(-60);
  if (!c.length) return <p className="py-8 text-center text-sm text-muted-foreground">No intraday data</p>;
  const lo = Math.min(...c.map((x) => x.low));
  const hi = Math.max(...c.map((x) => x.high));
  const pad = (hi - lo) * 0.25 || 1;
  const near = lines.filter((l) => l.price >= lo - pad && l.price <= hi + pad);
  const min = Math.min(lo, ...near.map((l) => l.price));
  const range = Math.max(hi, ...near.map((l) => l.price)) - min || 1;
  const y = (v: number) => 95 - ((v - min) / range) * 90;
  const step = 100 / c.length;

  return (
    <div className="relative" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-label="5-minute candles">
        {c.map((x, i) => {
          const color = x.close >= x.open ? "#10b981" : "#ef4444";
          const cx = (i + 0.5) * step;
          return (
            <g key={i} fill={color} stroke={color}>
              <line x1={cx} x2={cx} y1={y(x.high)} y2={y(x.low)} vectorEffect="non-scaling-stroke" />
              <rect x={cx - step * 0.35} width={step * 0.7} stroke="none" y={y(Math.max(x.open, x.close))}
                height={Math.max(0.4, Math.abs(y(x.open) - y(x.close)))} />
            </g>
          );
        })}
      </svg>
      {near.map((l, i) => (
        <div key={i} className={`pointer-events-none absolute inset-x-0 border-t border-dashed border-current ${l.up ? UP : DOWN}`}
          style={{ top: `${y(l.price)}%` }}>
          <span className="absolute right-0 -translate-y-1/2 rounded bg-card px-1.5 text-xs font-medium">
            {l.label} {num(l.price, 0)}
          </span>
        </div>
      ))}
    </div>
  );
}

/* The same data in everyday words */
function Simple({ d, vix, atlas, trade, wait }: { d: Obj; vix: Obj; atlas: Obj; trade: Obj; wait: boolean }) {
  const up = Number(d.nifty_day_change_pct) >= 0;
  const adv = Number(atlas.advancing ?? 0);
  const dec = Number(atlas.declining ?? 0);
  const cards = [
    { Icon: up ? TrendingUp : TrendingDown, q: "What is the market doing?", a: `${up ? "Up" : "Down"} ${Math.abs(Number(d.nifty_day_change_pct ?? 0)).toFixed(2)}% today`, c: up ? UP : DOWN },
    adv + dec > 0 && { Icon: Users, q: "Are most stocks joining in?", a: `${adv} rising, ${dec} falling`, c: adv >= dec ? UP : DOWN },
    vix.ltp && { Icon: Gauge, q: "How nervous are traders?", a: vix.fear_flag ? "Nervous, expect bigger swings" : `Fear gauge is ${String(vix.level).toLowerCase()}`, c: vix.fear_flag ? DOWN : "" },
    { Icon: Target, q: "Does the AI see a trade?", a: wait ? "No, it suggests waiting" : /long/i.test(trade.direction) ? "Yes, one that gains if prices rise" : "Yes, one that gains if prices fall", c: wait ? WARN : "" },
  ].filter(Boolean) as { Icon: typeof Gauge; q: string; a: string; c: string }[];

  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 font-semibold"><Lightbulb size={18} className="text-amber-500" /> In simple words</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ Icon, q, a, c }) => (
          <div key={q} className="rounded-xl border border-border bg-card p-4">
            <Icon size={22} className={c} />
            <p className="mt-2 text-xs text-muted-foreground">{q}</p>
            <p className={`font-semibold ${c}`}>{a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Panel({ title, icon: Icon, hint, aside, children }: { icon: typeof Gauge; hint?: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold"><Icon size={16} className="text-blue-500" />{title}</h2>
        <div className="text-right text-sm">{aside}</div>
      </div>
      <div className="space-y-3 text-sm leading-relaxed">
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

const Note = ({ children }: { children?: string }) =>
  children ? <p className="text-muted-foreground">{children}</p> : null;

function Stats({ items }: { items: [string, React.ReactNode, string?][] }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
      {items.map(([k, v, cls]) => (
        <div key={k}>
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className={`text-sm font-semibold ${cls ?? ""}`}>{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Signals({ items, value }: { items?: Obj[]; value: (s: Obj) => string }) {
  if (!items?.length) return null;
  return (
    <ul className="divide-y divide-border">
      {items.map((s, i) => (
        <li key={i} className="flex justify-between gap-3 py-1.5">
          <span className={s.sentiment ? tone(s.sentiment) : ""}>{s.description}</span>
          <span className="shrink-0 text-right text-muted-foreground">
            {value(s)}
            {s._freshness?.label && <span className="ml-2 text-xs">{s._freshness.label}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Report({ s }: { s: Obj }) {
  const d: Obj = s.data ?? {};
  const v: Obj = s.signal_verdict ?? {};
  const trade: Obj = d.trade_idea ?? {};
  const five: Obj = s.nifty_5min_summary ?? {};
  const vix: Obj = s.vix_analysis ?? {};
  const atlas: Obj = s.atlas_analysis ?? {};
  const boll: Obj = s.bollinger_analysis ?? {};
  const chart: Obj = s.chartink_analysis ?? {};
  const support: number[] = d.key_levels?.support ?? [];
  const resistance: number[] = d.key_levels?.resistance ?? [];
  const wait = !trade.direction || /wait/i.test(trade.direction);
  const trading: Line[] = wait ? [] : [
    { label: "Stop", price: Number(trade.stop_loss), up: false },
    { label: "T1", price: Number(trade.target_1), up: true },
    { label: "T2", price: Number(trade.target_2), up: true },
  ];
  const lines: Line[] = [
    ...support.slice(0, 2).map((p) => ({ label: "S", price: p, up: true })),
    ...resistance.slice(0, 2).map((p) => ({ label: "R", price: p, up: false })),
    ...trading,
  ].filter((l) => l.price > 0);
  const adv = Number(atlas.advancing ?? 0);
  const dec = Number(atlas.declining ?? 0);

  return (
    <>
      <header className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <h1 className="text-sm text-muted-foreground">Nifty 50, market {s.market_open ? "open" : "closed"}</h1>
          <p className="flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="text-5xl font-bold tracking-tight">{num(d.nifty_ltp)}</span>
            <span className={`text-lg font-semibold ${d.nifty_day_change_pct >= 0 ? UP : DOWN}`}>{signed(d.nifty_day_change_pct)}%</span>
          </p>
          <p>{d.one_liner}</p>
          <Stats items={[
            ["Sentiment", d.market_sentiment, tone(d.market_sentiment)],
            ["Trend", d.short_term_trend, tone(d.short_term_trend)],
            ["Probability", `${num(d.probability_score, 1)}%`],
            ["Confidence", d.confidence],
            ["A:D", d.advancing_declining_ratio],
          ]} />
        </div>
        <Panel icon={ShieldCheck} hint="The overall call after combining the signals." title={`Verdict: ${v.entry_confidence ?? "Avoid"}`}
          aside={<span className={tone(v.overall_bias)}>{v.overall_bias ?? "Neutral"}</span>}>
          <p>{v.verdict}</p>
          <Note>{`${v.sources_actionable ?? 0} of 3 sources actionable: ATLAS ${v.atlas_actionable ? "yes" : "no"}, Bollinger ${v.bollinger_actionable ? "yes" : "no"}, Chartink ${v.chartink_actionable ? "yes" : "no"}`}</Note>
          {v.vix_fear_active && <p className={DOWN}>VIX fear flag is active.</p>}
        </Panel>
      </header>

      <Simple d={d} vix={vix} atlas={atlas} trade={trade} wait={wait} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel icon={CandlestickChart} hint="Each bar is 5 minutes. Support is where falls may pause, resistance is where rises may stall." title="Today, 5-minute" aside={
            <a href="https://in.tradingview.com/chart/?symbol=NSE%3ANIFTY" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:underline">TradingView <ExternalLink size={13} /></a>}>
            <Stats items={[
              ["Open", num(five.open)], ["High", num(five.day_high)], ["Low", num(five.day_low)],
              ["Change", signed(five.day_change), Number(five.day_change) >= 0 ? UP : DOWN],
              ["Short term", five.short_term_trend, tone(five.short_term_trend)],
            ]} />
            <Chart candles={s.nifty_5min_candles ?? []} lines={lines} />
            <Stats items={[
              ["Support", support.map((n) => num(n, 0)).join(", ") || "—", UP],
              ["Resistance", resistance.map((n) => num(n, 0)).join(", ") || "—", DOWN],
            ]} />
            <Note>{d.nifty5min_interpretation}</Note>
          </Panel>

          <Panel icon={Target} hint="Stop loss is the exit if wrong. Targets are where to consider taking profit." title={wait ? "No trade setup right now" : `${trade.direction} setup`}
            aside={!wait && <span>Entry {trade.entry_zone ?? "—"}</span>}>
            {!wait && <Stats items={[
              ["Stop loss", num(trade.stop_loss, 0), DOWN],
              ["Target 1", num(trade.target_1, 0), UP],
              ["Target 2", num(trade.target_2, 0), UP],
            ]} />}
            <Note>{trade.rationale}</Note>
          </Panel>

          {[["Risks", d.risk_factors], ["What stands out", d.key_observations]].map(([title, items]: any) =>
            items?.length ? (
              <Panel icon={title === "Risks" ? AlertTriangle : Eye} key={title} title={title}>
                <ul className="list-disc space-y-1.5 pl-5">{items.map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
              </Panel>
            ) : null
          )}
        </div>

        <aside className="space-y-4">
          <Panel icon={Gauge} hint="Fear gauge: higher means bigger price swings are expected." title="India VIX" aside={vix.ltp ? <span className={vix.fear_flag ? DOWN : ""}>{vix.level}, {vix.trend}</span> : null}>
            {vix.ltp ? (
              <>
                <p className="text-2xl font-bold tabular-nums">
                  {num(vix.ltp)} <span className={`text-sm ${Number(vix.day_change_pct) >= 0 ? DOWN : UP}`}>{signed(vix.day_change_pct)}%</span>
                </p>
                {s.vix_5min_candles?.length > 0 && <Chart candles={s.vix_5min_candles} height={80} />}
                <Note>{vix.interpretation}</Note>
              </>
            ) : <Note>No VIX data available</Note>}
          </Panel>

          <Panel icon={ListChecks} title="Watchlist">
            {s.live_nifty_indices?.length ? (
              <table className="w-full tabular-nums">
                <tbody className="divide-y divide-border">
                  {s.live_nifty_indices.map((r: Obj, i: number) => {
                    const good = String(r.symbol).toUpperCase().includes("VIX") ? r.pcnt < 0 : r.pcnt >= 0;
                    return (
                      <tr key={i}>
                        <td className="py-1.5">{r.symbol}</td>
                        <td className="text-right">{num(r.ltp)}</td>
                        <td className={`text-right ${good ? UP : DOWN}`}>{signed(r.pcnt)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : <Note>No live index data</Note>}
          </Panel>
        </aside>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Panel icon={Users} hint="How many stocks and indicators are pointing up or down." title="ATLAS" aside={<span className={tone(atlas.trend)}>{atlas.trend ?? "Neutral"}</span>}>
          <Stats items={[
            ["Advancing", adv, UP], ["Declining", dec, DOWN],
            ["Positive", atlas.positive_indicators ?? 0, UP], ["Negative", atlas.negative_indicators ?? 0, DOWN],
            ["Probability", `${num(atlas.probability, 1)}%`],
          ]} />
          <div className="h-2 overflow-hidden rounded-full bg-red-500">
            <div className="h-full bg-emerald-500" style={{ width: `${adv + dec ? (adv / (adv + dec)) * 100 : 50}%` }} />
          </div>
          {(atlas.entry_signal === true || atlas.upbreakout === true) && (
            <p className={UP}>{[atlas.entry_signal === true && "Entry signal", atlas.upbreakout === true && "Upside breakout"].filter(Boolean).join(", ")}</p>
          )}
          <p>{atlas.action_advice}</p>
          <Note>{d.atlas_interpretation}</Note>
          <Note>{`Data ${atlas.freshness?.label ?? "unknown"}${atlas.freshness?.age_minutes != null ? `, ${Math.round(atlas.freshness.age_minutes)} min old` : ""}`}</Note>
        </Panel>

        <Panel icon={Layers} hint="Flags prices breaking out of their usual range." title="Bollinger" aside={<span className={tone(boll.bias)}>{boll.bias ?? "Neutral"}</span>}>
          <Stats items={[["Fresh breakouts", boll.breakout_fresh_count ?? 0], ["Fresh checks", boll.checkfirst_fresh_count ?? 0]]} />
          <p>{boll.action_advice}</p>
          {boll.breakout_signals?.length > 0 && <h3 className="font-medium">Breakouts</h3>}
          <Signals items={boll.breakout_signals?.slice(0, 3)} value={(x) => x.time ?? ""} />
          {boll.checkfirst_signals?.length > 0 && <h3 className="font-medium">Check first</h3>}
          <Signals items={boll.checkfirst_signals?.slice(0, 3)} value={(x) => x.time ?? ""} />
          <Note>{d.bollinger_interpretation}</Note>
        </Panel>

        <Panel icon={BarChart3} hint="Pattern scans, each with an estimated probability." title="Chartink" aside={<span className="font-semibold">{num(chart.avg_probability, 1)}% avg</span>}>
          <Stats items={[
            ["Bullish", chart.bullish_count ?? 0, UP], ["Bearish", chart.bearish_count ?? 0, DOWN],
            ["Under 5 min old", chart.fresh_count ?? 0],
          ]} />
          <p>{chart.action_advice}</p>
          <Signals items={chart.latest?.slice(0, 5)} value={(x) => `${num(x.probability, 0)}%`} />
          <Note>{d.chartink_interpretation}</Note>
        </Panel>
      </div>

      <footer className="border-t border-border pt-4 text-xs text-muted-foreground">
        {s.cached ? "Cached result" : "Live AI result"}, updated {d.last_updated ?? "—"}. For educational purposes only.
        Not financial advice. Consult a SEBI-registered advisor.
      </footer>
    </>
  );
}

export default async function NiftyAiSummaryPage() {
  let data: Obj | null = null;
  let error = "";

  try {
    const base = process.env.AI_NIFTYSUMMARY_URL ?? process.env.NEXT_PUBLIC_AI_NIFTYSUMMARY_URL ?? "";
    const res = await fetch(`${base}/nifty-summary`, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.detail?.toString() ?? `Server error ${res.status}`);
    if (!json) throw new Error("Invalid response from server");
    data = json;
  } catch (e) {
    console.error("nifty-summary fetch failed:", e);
    error = e instanceof Error ? e.message : String(e);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      {data ? <Report s={data} /> : (
        <div role="alert" className="py-16 text-center">
          <AlertTriangle size={28} className="mx-auto mb-3 text-red-500" />
          <p className="font-semibold">Couldn’t load market data</p>
          <p className="mt-2 break-words text-sm text-muted-foreground">{error}</p>
        </div>
      )}
    </main>
  );
}