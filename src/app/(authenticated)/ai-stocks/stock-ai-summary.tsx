import Link from "next/link";
import { cookies } from "next/headers";
import {
  BarChart3, Bell, ExternalLink, Eye, Gauge, Layers, Lightbulb, ShieldAlert, Target,
  TrendingDown, TrendingUp, Zap,
} from "lucide-react";
import { PlanLadder, RefreshButton } from "./stock-client";
import { FallbackImage } from "@/components/custom/cust_fallback_image";

type Signal = { name: string; timeframe: string };
export type Level = { price: number; strength: string; note: string };
export type Entry = {
  type: string; entry_zone: string; rationale: string; risk_reward: string;
  stop_loss: number; target_1: number; target_2: number;
};
type Analysis = {
  symbol: string; company_name: string; market_sentiment: string; one_liner: string;
  current_price: number; day_change_pct: number; timeframe: string; confidence: string;
  last_updated: string; indicator_summary: string; volume_analysis: string;
  support_levels: Level[]; resistance_levels: Level[]; entry_opportunities: Entry[];
  key_observations: string[]; risk_factors: string[];
  cached: boolean;
  screener: {
    bullish_signals: Signal[]; bearish_signals: Signal[];
    bullish_count: number; bearish_count: number; screener_bias: string; signal_summary: string;
  };
  alerts: {
    triggered_alerts: unknown[]; pending_alerts: unknown[];
    proximity_notes: string[]; alert_summary: string;
  };
  sources: { checks: { source: string; found: boolean; count: number }[]; found_count: number; total: number };
};

const UP = "text-emerald-600 dark:text-emerald-400";
const DOWN = "text-red-600 dark:text-red-400";
const fmt = (n: number) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function normalise(json: any, symbol: string): Analysis {
  const d = json.data ?? json;
  return {
    symbol: d.symbol ?? symbol,
    company_name: d.company_name ?? "",
    market_sentiment: d.market_sentiment ?? "",
    one_liner: d.one_liner ?? "",
    current_price: Number(d.current_price ?? 0),
    day_change_pct: Number(d.day_change_pct ?? 0),
    timeframe: d.timeframe ?? "",
    confidence: d.confidence ?? "",
    last_updated: d.last_updated ?? "",
    indicator_summary: d.indicator_summary ?? "",
    volume_analysis: d.volume_analysis ?? "",
    support_levels: d.support_levels ?? [],
    resistance_levels: d.resistance_levels ?? [],
    entry_opportunities: d.entry_opportunities ?? [],
    key_observations: d.key_observations ?? [],
    risk_factors: d.risk_factors ?? [],
    cached: json.cached ?? false,
    screener: {
      bullish_signals: [], bearish_signals: [], bullish_count: 0, bearish_count: 0,
      screener_bias: "Neutral", signal_summary: "", ...json.screener_analysis,
    },
    alerts: {
      triggered_alerts: [], pending_alerts: [], proximity_notes: [], alert_summary: "",
      ...json.alert_analysis,
    },
    sources: { checks: [], found_count: 0, total: 0, ...json.fetch_status },
  };
}

function Section({ title, icon: Icon, hint, children }: {
  title: string; icon: typeof Gauge; hint?: string; children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border pt-5">
      <h2 className="mb-1 flex items-center gap-2 text-base font-semibold"><Icon size={16} className="text-cyan-500" />{title}</h2>
      <p className="mb-3 text-xs text-muted-foreground">{hint}</p>
      {children}
    </section>
  );
}

function Bullets({ items, marker }: { items: string[]; marker: string }) {
  return (
    <ul className={`list-disc space-y-2 pl-5 text-sm leading-relaxed ${marker}`}>
      {items.map((t, i) => <li key={i}><span className="text-foreground">{t}</span></li>)}
    </ul>
  );
}

/* The same data in everyday words */
function Simple({ data }: { data: Analysis }) {
  const up = data.day_change_pct >= 0;
  const price = data.current_price;
  const floor = Math.max(0, ...data.support_levels.map((l) => l.price).filter((p) => p < price));
  const above = data.resistance_levels.map((l) => l.price).filter((p) => p > price);
  const ceiling = above.length ? Math.min(...above) : 0;
  const { bullish_count: bull, bearish_count: bear } = data.screener;
  const ideas = data.entry_opportunities.length;
  const cards = [
    { Icon: up ? TrendingUp : TrendingDown, q: "How is it doing today?", a: `${up ? "Up" : "Down"} ${Math.abs(data.day_change_pct).toFixed(2)}%`, c: up ? UP : DOWN },
    bull + bear > 0 && { Icon: Gauge, q: "What do the pattern checks say?", a: `${bull} point up, ${bear} point down`, c: bull > bear ? UP : bear > bull ? DOWN : "" },
    (floor > 0 || ceiling > 0) && { Icon: Layers, q: "Which prices matter next?", a: [floor && `Support ${fmt(floor)}`, ceiling && `Resistance ${fmt(ceiling)}`].filter(Boolean).join(", "), c: "" },
    { Icon: Target, q: "Does the AI list entry ideas?", a: ideas ? `Yes, ${ideas} to compare` : "No, none right now", c: "" },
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

function Report({ data }: { data: Analysis }) {
  const { screener: sc, alerts: al, sources: src } = data;
  const signals = sc.bullish_count + sc.bearish_count;
  const tv = data.symbol.replace("NSE:", "").replace(/-(EQ|BE|BZ)$/, "");
  const up = data.day_change_pct >= 0;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <header className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <FallbackImage
              src={`/assets/stockimages/${tv || "default"}.png`}
              alt={`${tv} logo`}
              width={56}
              height={56}
              className="shrink-0 rounded-xl border border-gray-100 shadow-sm dark:border-white/10"
            />
            <div className="min-w-0">
            <Link href={`/stocks/${data.symbol}`} className="text-lg font-semibold hover:underline">
              {data.company_name || data.symbol}
            </Link>
            <p className="text-sm text-muted-foreground">{data.symbol}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <a href={`https://in.tradingview.com/chart/?symbol=NSE%3A${encodeURIComponent(tv)}`} target="_blank" rel="noopener noreferrer"
              className="flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm hover:bg-muted">
              Chart <ExternalLink size={14} />
            </a>
            <RefreshButton />
          </div>
        </div>
        <p className="flex flex-wrap items-baseline gap-3 tabular-nums">
          <span className="text-4xl font-bold tracking-tight sm:text-5xl">{fmt(data.current_price)}</span>
          <span className={`text-lg font-semibold ${up ? UP : DOWN}`}>{up ? "+" : ""}{data.day_change_pct.toFixed(2)}%</span>
        </p>
        {data.one_liner && <p className="max-w-2xl text-base leading-relaxed">{data.one_liner}</p>}
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {[["Sentiment", data.market_sentiment], ["Confidence", data.confidence], ["Timeframe", data.timeframe]]
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex gap-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
        </dl>
      </header>

      <Simple data={data} />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-3 lg:sticky lg:top-4">
          <PlanLadder
            entries={data.entry_opportunities}
            supports={data.support_levels}
            resistances={data.resistance_levels}
            price={data.current_price}
          />
        </div>

        <div className="space-y-6">
          {(al.triggered_alerts.length > 0 || al.pending_alerts.length > 0) && (
            <Section icon={Bell} hint="Price conditions being watched." title={`Alerts: ${al.triggered_alerts.length} triggered, ${al.pending_alerts.length} pending`}>
              <Bullets items={[al.alert_summary, ...al.proximity_notes].filter(Boolean)} marker="marker:text-amber-500" />
            </Section>
          )}
          {data.risk_factors.length > 0 && (
            <Section icon={ShieldAlert} hint="What could go wrong." title="Risks"><Bullets items={data.risk_factors} marker="marker:text-red-500" /></Section>
          )}
          {data.key_observations.length > 0 && (
            <Section icon={Eye} title="What stands out"><Bullets items={data.key_observations} marker="marker:text-muted-foreground" /></Section>
          )}
          {signals > 0 && (
            <Section icon={Zap} hint="Automatic pattern checks: bullish points up, bearish points down." title={`Screeners: ${sc.screener_bias}`}>
              <div className="mb-1 flex justify-between text-sm font-medium">
                <span className={UP}>{sc.bullish_count} bullish</span>
                <span className={DOWN}>{sc.bearish_count} bearish</span>
              </div>
              <div className="mb-3 h-2 overflow-hidden rounded-full bg-red-500">
                <div className="h-full bg-emerald-500" style={{ width: `${(sc.bullish_count / signals) * 100}%` }} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...sc.bullish_signals.map((s) => ({ ...s, t: UP })), ...sc.bearish_signals.map((s) => ({ ...s, t: DOWN }))].map((s, i) => (
                  <span key={i} className={`rounded-md bg-muted px-2 py-1 text-xs ${s.t}`}>{s.name} {s.timeframe}</span>
                ))}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{sc.signal_summary}</p>
            </Section>
          )}
          {(data.indicator_summary || data.volume_analysis) && (
            <Section icon={BarChart3} hint="Momentum readings and how much is being traded." title="Indicators and volume">
              <div className="space-y-2 text-sm leading-relaxed">
                <p>{data.indicator_summary}</p>
                <p>{data.volume_analysis}</p>
              </div>
            </Section>
          )}
          <details className="border-t border-border pt-4 text-sm">
            <summary className="cursor-pointer font-medium">{src.found_count} of {src.total} data sources available</summary>
            <ul className="mt-3 space-y-1.5">
              {src.checks.map((c) => (
                <li key={c.source} className="flex justify-between gap-3">
                  <span>{c.source}</span>
                  <span className={c.found ? "text-muted-foreground" : DOWN}>{c.found ? (c.count ? `${c.count} rows` : "Found") : "Missing"}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>

      <footer className="border-t border-border pt-4 text-xs text-muted-foreground">
        {data.cached ? "Cached result" : "Live AI result"}, updated {data.last_updated}. For educational purposes only.
        Not financial advice. Consult a SEBI-registered advisor.
      </footer>
    </main>
  );
}

async function getAnalysis(symbol: string): Promise<Analysis> {
  const base = process.env.AI_SUMMARY_URL ?? process.env.NEXT_PUBLIC_AI_SUMMARY_URL ?? "/api";
  const local = base.startsWith("/"); // server fetch needs an absolute URL
  const origin = local ? process.env.APP_URL ?? `http://127.0.0.1:${process.env.PORT ?? 3000}` : "";
  const res = await fetch(`${origin}${base}/analysis/${encodeURIComponent(symbol)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
    headers: local ? { cookie: (await cookies()).toString() } : {},
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail ?? `Server error ${res.status}`);
  }
  return normalise(await res.json(), symbol);
}

export default async function StockAiSummary({ symbol }: { symbol: string }) {
  let data: Analysis;
  try {
    data = await getAnalysis(symbol);
  } catch (e) {
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="font-semibold">Couldn’t analyse {symbol}</p>
        <p className="my-3 break-words text-sm text-muted-foreground">{e instanceof Error ? e.message : String(e)}</p>
        <RefreshButton label="Try again" />
      </div>
    );
  }
  return <Report key={data.symbol} data={data} />;
}