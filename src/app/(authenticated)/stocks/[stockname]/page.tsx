// Server Component: all data is fetched here, so `curl` receives it in the HTML.
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BellOff, Building2, CandlestickChart,
  ChevronRight, ExternalLink, FileText, History, Layers, Newspaper, Radar,
  TrendingDown, TrendingUp,
} from "lucide-react";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import { fetchHistoricalData, fetchStockSummary } from "@/lib/supabaseDB/supabase_historical";
import { getAlertsBySymbol } from "@/lib/supabaseDB/supabase_alerts";
import { fetchScreenersForStock } from "@/lib/supabaseDB/supabase_screeners_stock";
import { AskAI, Logo, PriceChart, Scanner } from "./stock-client";
import { RecentAlerts } from "./recent-alerts";

const RANGES = ["3m", "6m", "1y", "3y", "5y"] as const;
type Range = (typeof RANGES)[number];

type Props = {
  params: Promise<{ stockname: string }>;
  searchParams: Promise<{ range?: string }>;
};

const parseSymbol = (raw: string) => decodeURIComponent(raw).toUpperCase();
const inr = (n: number) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d: string | number | Date) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const tone = (n: number) =>
  n >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";

// One failing source should not take down the whole page.
async function safe<T>(job: () => Promise<T>): Promise<T | null> {
  try {
    return await job();
  } catch (e) {
    console.error(e);
    return null;
  }
}

export async function generateMetadata({ params }: Pick<Props, "params">) {
  const symbol = parseSymbol((await params).stockname);
  const title = `${symbol} Analysis - OptionXi`;
  const description = `Price, chart, alerts and scanner signals for ${symbol}.`;
  return {
    title,
    description,
    openGraph: { title, description, url: `https://app.optionxi.com/stocks/${encodeURIComponent(symbol)}`, images: ["/metadata/opengraph-image.jpg"] },
    twitter: { card: "summary_large_image", title, description, images: ["/metadata/twitter-image.jpg"] },
  };
}

export default async function StockDetailPage({ params, searchParams }: Props) {
  const symbol = parseSymbol((await params).stockname);
  if (!/^[A-Z0-9&_-]{1,30}$/.test(symbol)) notFound();

  const asked = (await searchParams).range as Range;
  const range: Range = RANGES.includes(asked) ? asked : "1y";
  const ns = `${symbol}.NS`;

  const [summaryRes, historyRes, alertsRes, bullish, bearish] = await Promise.all([
    safe(() => fetchStockSummary(ns)),
    safe(() => fetchHistoricalData(ns, range)),
    safe(() => getAlertsBySymbol(symbol, 1, 5)),
    safe(() => fetchScreenersForStock("bullish", symbol)),
    safe(() => fetchScreenersForStock("bearish", symbol)),
  ]);

  // Single reference time so alerts and scanner cards measure "time ago" from the same moment.
  const now = Date.now();

  const s = summaryRes && !summaryRes.error ? summaryRes.data : null;
  const history = historyRes && !historyRes.error ? historyRes.data ?? [] : null;
  if (!s && history?.length === 0) notFound();

  // Field names are guessed: match them to AlertModel.
  const alerts = alertsRes
    ? (alertsRes.data ?? []).map((a) => {
        const row = a as unknown as Record<string, unknown>;
        return {
          id: a.id,
          createdAt: new Date(a.created_at).getTime() && typeof a.created_at !== "string"
            ? new Date(a.created_at).toISOString()
            : String(a.created_at),
          sentiment: String(a.sentiment ?? ""),
          text: String(row.message ?? row.title ?? row.description ?? ""),
        };
      })
    : null;
  const points = history ?? [];
  const avg = (i: number, n: number) =>
    i < n - 1 ? null : points.slice(i - n + 1, i + 1).reduce((a, p) => a + p.price, 0) / n;
  const chart = points.map((p, i) => ({ Date: p.date, Price: p.price, SMA20: avg(i, 20), SMA50: avg(i, 50) }));

  const position = s ? Math.min(100, Math.max(0, Number(s.pricePosition))) : 0;
  const q = encodeURIComponent(symbol);
  const links = [
    { label: "TradingView chart", icon: CandlestickChart, href: `https://in.tradingview.com/chart/?symbol=NSE:${q}` },
    { label: "Option chain", icon: Layers, href: `https://www.nseindia.com/get-quotes/derivatives?symbol=${q}` },
    { label: "NSE quote", icon: FileText, href: `https://www.nseindia.com/get-quotes/equity?symbol=${q}` },
    { label: "News", icon: Newspaper, href: `https://finance.yahoo.com/quote/${q}.NS/news/` },
    { label: "Technicals", icon: Activity, href: `https://in.tradingview.com/symbols/NSE-${q}/technicals/` },
    { label: "Company financials", icon: Building2, href: `https://www.screener.in/company/${q}/` },
  ];
  const groups = [
    { title: "Signs of strength", type: "bullish" as const, list: bullish, icon: TrendingUp, color: "text-emerald-600" },
    { title: "Signs of weakness", type: "bearish" as const, list: bearish, icon: TrendingDown, color: "text-rose-600" },
  ];
  const panel = "scroll-mt-32 rounded-2xl border bg-card p-4 sm:p-6";
  const heading = "flex items-center gap-2 text-lg font-semibold";
  const empty = "mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground";

  return (
    <ContentLayout title="Stock Analysis">
      <div className="mx-auto max-w-6xl space-y-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground">{symbol}</span>
        </nav>

        <header className={panel}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <Logo symbol={symbol} />
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">{symbol}</h1>
                  <p className="text-sm text-muted-foreground">NSE share</p>
                </div>
              </div>
              {s ? (
                <>
                  <p className="mt-5 text-5xl font-bold tracking-tight tabular-nums">{inr(s.currentPrice)}</p>
                  <p className={`mt-1 flex items-center gap-1 font-medium ${tone(Number(s.priceChange))}`}>
                    {Number(s.priceChange) >= 0 ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                    {Number(s.priceChange) >= 0 ? "Up" : "Down"} {Math.abs(Number(s.priceChange))}% from {inr(s.previousClose)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Updated {s.lastUpdated}</p>
                </>
              ) : (
                <p className="mt-5 text-sm text-muted-foreground">Price summary could not load. Refresh to try again.</p>
              )}
            </div>

            {s && (
              <dl className="grid w-full grid-cols-3 gap-4 sm:w-auto sm:gap-8">
                {([["1 week", s.weeklyChange], ["1 month", s.monthlyChange], ["1 year", s.yearlyChange]] as const).map(([label, v]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className={`text-xl font-semibold tabular-nums ${tone(Number(v))}`}>{Number(v) > 0 && "+"}{v}%</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {s && (
            <div className="mt-6 border-t pt-5">
              <p className="text-sm">
                Where today’s price sits in the past year: <strong>{Math.round(position)}%</strong> of the way from lowest to highest
              </p>
              <div className="relative mt-3 h-2 rounded-full bg-muted">
                <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-background bg-foreground" style={{ left: `${position}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                <span>Lowest {inr(s.lowPrice52W)}</span>
                <span>Highest {inr(s.highPrice52W)}</span>
              </div>
            </div>
          )}
        </header>

        <nav aria-label="Sections" className="sticky top-14 z-10 flex gap-1 overflow-x-auto rounded-xl border bg-background/95 p-1 backdrop-blur">
          {([["chart", "Chart", CandlestickChart], ["alerts", "Alerts", Bell], ["scanners", "Scanners", Radar], ["research", "Research", ExternalLink]] as const).map(([id, label, Icon]) => (
            <a key={id} href={`#${id}`} className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted">
              <Icon className="h-4 w-4" /> {label}
            </a>
          ))}
        </nav>

        <section id="chart" className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={heading}><CandlestickChart className="h-5 w-5" /> Price history</h2>
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {RANGES.map((r) => (
                <Link key={r} href={`?range=${r}`} scroll={false} aria-current={r === range ? "true" : undefined}
                  className={`rounded-md px-3 py-1 text-sm font-medium ${r === range ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
                  {r.toUpperCase()}
                </Link>
              ))}
            </div>
          </div>
          {chart.length > 1 ? (
            <>
              <div className="mt-4"><PriceChart data={chart} /></div>
              <details className="mt-4 text-sm">
                <summary className="flex cursor-pointer items-center gap-2 font-medium"><History className="h-4 w-4" /> Last 10 closing prices</summary>
                <table className="mt-3 w-full tabular-nums">
                  <tbody>
                    {points.slice(-10).reverse().map((p) => (
                      <tr key={String(p.date)} className="border-t">
                        <td className="py-2 text-muted-foreground">{day(p.date)}</td>
                        <td className="py-2 text-right font-medium">{inr(p.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <p className={empty}>{history ? "Not enough price history for this range. Pick a longer one." : "The chart could not load. Refresh to try again."}</p>
          )}
        </section>

        <RecentAlerts symbol={symbol} alerts={alerts} serverNow={now} />

        <section id="scanners" className={panel}>
          <h2 className={heading}><Radar className="h-5 w-5" /> Scanners that picked up {symbol}</h2>
          {groups.map(({ title, type, list, icon: Icon, color }) => (
            <div key={type} className="mt-5">
              <h3 className="flex items-center gap-2 font-medium">
                <Icon className={`h-4 w-4 ${color}`} /> {title} ({list?.length ?? 0})
              </h3>
              {list?.length ? (
                <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {list.map((sc) => (
                    <Scanner key={sc.id} screener={sc} type={type} category={type} now={now} />
                  ))}
                </div>
              ) : (
                <p className={empty}>{list ? "No scanners match right now." : "Scanners could not load."}</p>
              )}
            </div>
          ))}
        </section>

        <section id="research" className={panel}>
          <h2 className={heading}><ExternalLink className="h-5 w-5" /> Research elsewhere</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {links.map(({ label, icon: Icon, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border p-3 text-sm font-medium hover:bg-muted">
                <Icon className="h-5 w-5 shrink-0" /> <span className="flex-1">{label}</span>
              </a>
            ))}
          </div>
        </section>
      </div>
      <AskAI symbol={symbol} />
    </ContentLayout>
  );
}