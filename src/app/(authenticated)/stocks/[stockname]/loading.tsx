import Link from "next/link";
import { Bell, CandlestickChart, ChevronRight, ExternalLink, Radar, TrendingDown, TrendingUp } from "lucide-react";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import { SymbolName } from "./symbol-name";

const Sk = ({ className }: { className: string }) => (
  <div aria-hidden className={`animate-pulse rounded-md bg-muted motion-reduce:animate-none ${className}`} />
);
const panel = "rounded-2xl border bg-card p-4 sm:p-6";
const heading = "flex items-center gap-2 text-lg font-semibold";

export default function Loading() {
  return (
    <ContentLayout title="Stock Analysis">
      <div className="mx-auto max-w-6xl space-y-5" aria-busy="true">
        <p role="status" className="sr-only">Loading stock data</p>

        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/">Home</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground"><SymbolName /></span>
        </nav>

        <header className={panel}>
          <div className="flex items-center gap-3">
            <Sk className="h-10 w-10 rounded-full" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight"><SymbolName /></h1>
              <p className="text-sm text-muted-foreground">NSE share</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <Sk className="h-12 w-52" />
              <Sk className="h-5 w-40" />
              <Sk className="h-3 w-28" />
            </div>
            <div className="grid w-full grid-cols-3 gap-4 sm:w-auto sm:gap-8">
              {["1 week", "1 month", "1 year"].map((l) => (
                <div key={l}>
                  <p className="text-sm text-muted-foreground">{l}</p>
                  <Sk className="mt-1 h-7 w-16" />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 space-y-3 border-t pt-5">
            <Sk className="h-4 w-full max-w-md" />
            <Sk className="h-2 w-full rounded-full" />
            <div className="flex justify-between"><Sk className="h-4 w-28" /><Sk className="h-4 w-28" /></div>
          </div>
        </header>

        <div className="flex gap-1 rounded-xl border p-1">
          {([["Chart", CandlestickChart], ["Alerts", Bell], ["Scanners", Radar], ["Research", ExternalLink]] as const).map(([l, Icon]) => (
            <span key={l} className="flex flex-1 items-center justify-center gap-2 px-3 py-2 text-sm font-medium">
              <Icon className="h-4 w-4" /> {l}
            </span>
          ))}
        </div>

        <section className={panel}>
          <h2 className={heading}><CandlestickChart className="h-5 w-5" /> Price history</h2>
          <Sk className="mt-4 h-80 w-full" />
        </section>

        <section className={panel}>
          <h2 className={heading}><Bell className="h-5 w-5" /> Recent alerts</h2>
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-4 flex gap-3">
              <Sk className="h-10 w-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2"><Sk className="h-4 w-32" /><Sk className="h-4 w-3/4" /></div>
              <Sk className="h-4 w-24" />
            </div>
          ))}
        </section>

        <section className={panel}>
          <h2 className={heading}><Radar className="h-5 w-5" /> Scanners that picked up <SymbolName /></h2>
          {([["Signs of strength", TrendingUp, "text-emerald-600"], ["Signs of weakness", TrendingDown, "text-rose-600"]] as const).map(([t, Icon, color]) => (
            <div key={t} className="mt-5">
              <h3 className="flex items-center gap-2 font-medium"><Icon className={`h-4 w-4 ${color}`} /> {t}</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => <Sk key={i} className="h-24 w-full rounded-xl" />)}
              </div>
            </div>
          ))}
        </section>
      </div>
    </ContentLayout>
  );
}