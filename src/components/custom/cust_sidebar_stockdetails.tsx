"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
// import AISummaryFloatingButton from "@/app/(authenticated)/my-watchlist/ai-summary";
import { StockAreaChart } from "@/components/chart/chart-area-chart";
import { FallbackImage } from "@/components/custom/cust_fallback_image";
import NoStockData from "@/components/custom/cust_error_page";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fetchHistoricalData } from "@/lib/supabaseDB/supabase_historical";
import { StockDataPoint } from "@/datamodels/stock_historical";
import { Skeleton } from "../ui/skeleton";

const RANGES = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12, All: 0 } as const;
type Range = keyof typeof RANGES;

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

// "NSE:BAJAJ-AUTO-EQ" -> "BAJAJ-AUTO"
const toSymbol = (raw: string) => {
  const s = decodeURIComponent(raw).toUpperCase();
  return s.slice(s.indexOf(":") + 1).replace(/-(EQ|BE|BZ|SM|ST)$/, "");
};

const monthsBefore = (date: string, months: number) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() - months);
  return d;
};

const links = (s: string) => {
  const q = encodeURIComponent(s);
  // TradingView writes M&M and BAJAJ-AUTO as M_M and BAJAJ_AUTO
  const tv = s.replace(/[&-]/g, "_");
  return [
    ["TradingView chart", `https://in.tradingview.com/chart/?symbol=NSE:${tv}`],
    ["Technicals", `https://in.tradingview.com/symbols/NSE-${tv}/technicals/`],
    ["NSE quote", `https://www.nseindia.com/get-quotes/equity?symbol=${q}`],
    ["Option chain", `https://www.nseindia.com/get-quotes/derivatives?symbol=${q}`],
    ["Screener", `https://www.screener.in/company/${q}/`],
    ["Yahoo news", `https://finance.yahoo.com/quote/${q}.NS/news/`],
  ];
};

function useHistory(symbol: string) {
  const [state, setState] = useState<{ symbol: string; data: StockDataPoint[]; error?: string }>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await fetchHistoricalData(`${symbol}.NS`);
        if (error) throw error;
        if (!cancelled) setState({ symbol, data: data || [] });
      } catch (e: any) {
        if (!cancelled) setState({ symbol, data: [], error: e?.message ?? "Request failed" });
      }
    })();
    return () => { cancelled = true; };
  }, [symbol]);

  // never show the previous stock's data while the next one loads
  return state?.symbol === symbol ? state : undefined;
}

export default function StockDetailSideBarPage({ stockname }: { stockname: string }) {
  const symbol = toSymbol(stockname);
  const history = useHistory(symbol);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [range, setRange] = useState<Range>("6M");

  // SMAs use the full history, so short ranges still have values
  const series = useMemo(() => {
    const data = history?.data ?? [];
    const sma = (i: number, n: number) =>
      i < n - 1 ? null : data.slice(i - n + 1, i + 1).reduce((a, d) => a + d.price, 0) / n;
    return data.map((d, i) => ({ Date: d.date, Price: d.price, SMA20: sma(i, 20), SMA50: sma(i, 50) }));
  }, [history]);

  if (history && !history.error && series.length < 2) return <NoStockData />;

  const last = series[series.length - 1];
  const since = (months: number) =>
    !last || !months ? series : series.filter((d) => new Date(d.Date) >= monthsBefore(last.Date, months));

  const visible = since(RANGES[range]);
  const year = since(12).map((d) => d.Price);
  const low = Math.min(...year);
  const high = Math.max(...year);
  const position = last && high > low ? ((last.Price - low) / (high - low)) * 100 : 50;

  const prev = series[series.length - 2];
  const change = last && prev ? last.Price - prev.Price : 0;
  const pct = prev ? (change / prev.Price) * 100 : 0;
  const tone = change >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";

  return (
    <>
      <article className="w-full divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card text-card-foreground tabular-nums">
        <header className="p-5">
          <div className="flex items-center gap-3">
            <FallbackImage
              src={`/assets/stockimages/${symbol}.png`}
              alt=""
              width={40}
              height={40}
              className="rounded-lg"
            />
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{symbol}</h1>
            <Link href={`/stocks/${symbol}`} className="flex items-center text-sm font-medium text-primary hover:underline">
              Full overview <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {last && (
            <>
              <div className="mt-4 flex flex-wrap items-baseline gap-x-3">
                <span className="text-4xl font-semibold tracking-tight">{inr(last.Price)}</span>
                <span className={`text-sm font-medium ${tone}`}>
                  {change >= 0 ? "+" : ""}{change.toFixed(2)} ({pct.toFixed(2)}%)
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Close on {new Date(last.Date).toLocaleDateString("en-IN", { dateStyle: "medium" })}
              </p>

              <div className="mt-5">
                <div className="relative h-1 rounded-full bg-muted">
                  <span
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-card"
                    style={{ left: `${position}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>{inr(low)}</span>
                  <span>52-week closing range</span>
                  <span>{inr(high)}</span>
                </div>
              </div>
            </>
          )}
        </header>

        <section className="p-3">
          {!history ? (
            <div className="p-2 flex flex-col space-y-4">
              <Skeleton className="h-96 w-full" />
            </div>
          ) : history.error ? (
            <p role="alert" className="p-2 text-sm text-red-600">Couldn’t load price history: {history.error}</p>
          ) : (
            <>
              <div className="mb-3 flex gap-1">
                {(Object.keys(RANGES) as Range[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    aria-pressed={r === range}
                    className="flex-1 rounded-md py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background"
                  >
                    {r}
                  </button>
                ))}
              </div>
              <StockAreaChart
                data={visible}
                index="Date"
                height={isDesktop ? 300 : 240}
                valueFormatter={inr}
                series={[
                  { key: "Price", label: "Price", color: "#6366f1", kind: "area" },
                  { key: "SMA20", label: "SMA 20", color: "#f59e0b", kind: "line", dashed: true },
                  { key: "SMA50", label: "SMA 50", color: "#10b981", kind: "line", dashed: true },
                ]}
              />
            </>
          )}
        </section>

        <Link href={`/financials/${symbol}`} className="flex items-center justify-between p-5 text-sm font-medium hover:bg-muted">
          Financial summary <ChevronRight className="h-4 w-4" />
        </Link>

        <nav aria-label="External research" className="grid grid-cols-2 gap-px bg-border">
          {links(symbol).map(([label, href]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between bg-card px-5 py-3 text-sm hover:bg-muted"
            >
              {label} <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
            </a>
          ))}
        </nav>
      </article>

      {/* <AISummaryFloatingButton symbol={symbol} /> */}
    </>
  );
}