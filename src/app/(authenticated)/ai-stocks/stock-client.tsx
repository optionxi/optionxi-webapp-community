"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, AlertTriangle, BarChart3, Brain, CandlestickChart, CheckCircle2, Layers, Loader2,
  RefreshCw, Target, Zap,
} from "lucide-react";
import type { Entry, Level } from "./stock-ai-summary";

const UP = "text-emerald-600 dark:text-emerald-400";
const DOWN = "text-red-600 dark:text-red-400";
const fmt = (n: number) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function RefreshButton({ label }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button onClick={() => start(() => router.refresh())} disabled={pending} aria-label="Refresh analysis"
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border hover:bg-muted ${label ? "px-4 text-sm" : "w-9"}`}>
      <RefreshCw size={14} className={pending ? "animate-spin" : ""} />{label}
    </button>
  );
}

export function PlanLadder({ entries, supports, resistances, price }: {
  entries: Entry[]; supports: Level[]; resistances: Level[]; price: number;
}) {
  const [pick, setPick] = useState(0);
  const plan = entries[pick];
  return (
    <>
          {entries.length > 0 && (
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {entries.map((e, i) => (
                <button key={i} onClick={() => setPick(i)} aria-pressed={i === pick}
                  className={`flex-1 rounded-md px-2 py-1.5 text-sm ${i === pick ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"}`}>
                  {e.type}
                </button>
              ))}
            </div>
          )}
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Target size={14} className="shrink-0" />
            Support is where falls may pause, resistance where rises may stall. Stop loss is the exit if wrong.
          </p>
          {plan && (
            <div className="text-sm leading-relaxed">
              <p className="font-medium">Entry {plan.entry_zone}, risk/reward {plan.risk_reward}</p>
              <p className="text-muted-foreground">{plan.rationale}</p>
            </div>
          )}
          <Ladder price={price} supports={supports} resistances={resistances} plan={plan} />
    </>
  );
}

/* Signature element: every price that matters, on one ladder */
function Ladder({ price, supports, resistances, plan }: {
  price: number; supports: Level[]; resistances: Level[]; plan?: Entry;
}) {
  const rows = [
    ...resistances.map((l) => ({ price: l.price, label: `Resistance, ${l.strength}`, note: l.note, tone: DOWN })),
    ...supports.map((l) => ({ price: l.price, label: `Support, ${l.strength}`, note: l.note, tone: UP })),
    ...(plan ? [
      { price: plan.target_2, label: "Target 2", note: "", tone: UP },
      { price: plan.target_1, label: "Target 1", note: "", tone: UP },
      { price: plan.stop_loss, label: "Stop loss", note: "", tone: DOWN },
    ] : []),
    { price, label: "Current price", note: "", tone: "now" },
  ]
    .filter((r) => Number(r.price) > 0)
    .sort((a, b) => b.price - a.price);

  return (
    <ol className="overflow-hidden rounded-xl border border-border bg-card tabular-nums">
      {rows.map((r, i) => {
        const now = r.tone === "now";
        const gap = price ? (r.price / price - 1) * 100 : 0;
        return (
          <li key={i} className={`border-b border-border px-4 py-2.5 last:border-0 ${now ? "bg-foreground text-background" : ""}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={`text-sm font-medium ${now ? "" : r.tone}`}>{r.label}</span>
              <span className="ml-auto text-xs opacity-60">
                {now ? "" : `${gap > 0 ? "+" : ""}${gap.toFixed(1)}%`}
              </span>
              <span className="min-w-24 text-right font-semibold">{fmt(r.price)}</span>
            </div>
            {r.note && <p className="mt-0.5 text-xs text-muted-foreground">{r.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

const STEPS = [
  [Activity, "Establishing connection", "Version check and market status"],
  [CandlestickChart, "Loading price history", "Last 30 daily candles"],
  [BarChart3, "Reading indicators", "RSI, EMA, SMA, volume"],
  [AlertTriangle, "Checking alerts", "Active conditions and targets"],
  [Layers, "Pulling financials", "Balance sheet and P&L, 3 years"],
  [Zap, "Running screeners", "Bullish and bearish pattern scan"],
  [Brain, "Generating insights", "AI analysing everything"],
] as const;

/* Steps advance on a timer while the request runs, so they add no delay */
export function Loading({ symbol }: { symbol: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 420);
    return () => clearInterval(id);
  }, [symbol]);
  const [Icon, label, sub] = STEPS[step];
  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  return (
    <div role="status" className="mx-auto max-w-lg px-4 py-10 text-center">
      <div className="relative mx-auto mb-6 grid h-24 w-24 place-items-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-border border-t-cyan-500" />
        <Icon size={28} className="text-cyan-500" />
      </div>
      <p className="text-xs font-semibold text-cyan-500">{symbol}</p>
      <h2 className="text-xl font-bold">{label}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{sub}</p>
      <div className="h-1 overflow-hidden rounded-full bg-border">
        <div className="h-full bg-cyan-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mb-5 mt-1 text-right text-xs text-muted-foreground">{pct}%</p>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card text-left text-sm">
        {STEPS.map(([I, name], i) => (
          <li key={name} className={`flex items-center gap-3 px-4 py-3 ${i > step ? "text-muted-foreground/50" : ""}`}>
            <I size={16} />
            <span className="flex-1">{name}</span>
            {i < step && <CheckCircle2 size={16} className="text-emerald-500" />}
            {i === step && <Loader2 size={16} className="animate-spin text-cyan-500" />}
          </li>
        ))}
      </ul>
    </div>
  );
}