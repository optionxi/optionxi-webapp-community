"use client";

import { useEffect, useState } from "react";
import { Activity, BarChart3, Brain, CandlestickChart, CheckCircle2, Link2, Loader2, ShieldCheck, TrendingUp, Zap } from "lucide-react";

const STEPS = [
  [Link2, "Connecting", "Market data and version check"],
  [CandlestickChart, "Nifty 5-min data", "Live candles"],
  [ShieldCheck, "VIX analysis", "India VIX volatility index"],
  [Activity, "ATLAS indicators", "Advancing, declining, probability"],
  [Zap, "Bollinger Bands", "Signal freshness check"],
  [BarChart3, "Chartink signals", "Probability scores"],
  [TrendingUp, "Live indices", "Nifty, BankNifty, VIX, IT, Midcap"],
  [Brain, "AI analysis", "Generating insights"],
] as const;

/* Steps advance on a timer while the request runs, so they add no delay */
export default function Loading() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 420);
    return () => clearInterval(id);
  }, []);
  const [Icon, label, sub] = STEPS[step];
  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  return (
    <div role="status" className="mx-auto max-w-lg py-8 text-center">
      <div className="relative mx-auto mb-6 grid h-24 w-24 place-items-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-border border-t-blue-500" />
        <Icon size={28} className="text-blue-500" />
      </div>
      <h2 className="text-lg font-bold">{label}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{sub}</p>
      <div className="h-1 overflow-hidden rounded-full bg-border">
        <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mb-5 mt-1 text-right text-xs text-muted-foreground">{pct}%</p>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card text-left text-sm">
        {STEPS.map(([I, name], i) => (
          <li key={name} className={`flex items-center gap-3 px-4 py-3 ${i > step ? "text-muted-foreground/50" : ""}`}>
            <I size={16} />
            <span className="flex-1">{name}</span>
            {i < step && <CheckCircle2 size={16} className="text-emerald-500" />}
            {i === step && <Loader2 size={16} className="animate-spin text-blue-500" />}
          </li>
        ))}
      </ul>
    </div>
  );
}