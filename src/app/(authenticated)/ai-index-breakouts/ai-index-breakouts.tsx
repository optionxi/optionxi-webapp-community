// Server component: everything here is in the HTML response
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BreakoutChart from "./breakout-chart";
import { formatTime, type Group } from "./data";

const num = (n: number | null) =>
  n == null ? "—" : n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tone = (up: boolean) =>
  up ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";
const shift = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
const nav = "grid size-9 place-items-center rounded-md hover:bg-muted focus-visible:outline focus-visible:outline-2";

export default function AIPickedIndex({ date, today, groups, failed }: {
  date: string; today: string; groups: Group[]; failed: boolean;
}) {
  const label = new Date(date).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

  return (
    <section className="mx-auto mt-6 w-full max-w-6xl space-y-6 tabular-nums">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">NIFTY and BANKNIFTY breakouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">AI picks on the 5-minute chart, times in IST.</p>
        </div>
        <nav aria-label="Trading date" className="flex items-center gap-1 rounded-lg border p-1">
          <Link href={`?date=${shift(date, -1)}`} aria-label="Previous day" className={nav}>
            <ChevronLeft className="size-4" />
          </Link>
          <time dateTime={date} className="min-w-36 text-center text-sm font-medium">{label}</time>
          {date < today ? (
            <Link href={`?date=${shift(date, 1)}`} aria-label="Next day" className={nav}>
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span className={`${nav} opacity-30`}><ChevronRight className="size-4" /></span>
          )}
        </nav>
      </header>

      {failed && (
        <p role="alert" className="rounded-lg border border-rose-500/30 p-4 text-sm">
          Couldn’t load breakouts. Reload the page to try again.
        </p>
      )}

      {!failed && groups.length === 0 && (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No breakouts recorded for {label}.
          {date < today && <Link href="?" className="ml-2 underline">Go to today</Link>}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {groups.map((g) => (
          <article key={g.symbol} className="overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-3 p-5">
              <div>
                <h2 className="text-sm font-medium text-muted-foreground">{g.symbol}, {g.sentiment.toLowerCase()}</h2>
                <p className="text-3xl font-semibold tracking-tight">{num(g.latest)}</p>
              </div>
              <div className="text-right text-sm">
                {g.change != null && (
                  <p className={`text-lg font-semibold ${tone(g.change >= 0)}`}>
                    {g.change >= 0 ? "+" : ""}{num(g.change)} pts
                  </p>
                )}
                <p className="text-muted-foreground">since first breakout at {num(g.start)}</p>
              </div>
            </div>

            <BreakoutChart candles={g.candles} breakouts={g.breakouts} />

            <ol className="divide-y border-t">
              {g.breakouts.map((b, i) => (
                <li key={b.id} className="flex gap-3 px-5 py-3 text-sm">
                  <span className={`w-5 font-semibold ${tone(b.up)}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {b.up ? "High" : "Low"} breakout at <time dateTime={b.time}>{formatTime(b.time)}</time>
                    </p>
                    <p className="text-muted-foreground">{b.note}</p>
                  </div>
                  <span className="font-medium">{num(b.price)}</span>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>

      <p className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">
        For information and education only, not financial or trading advice. AI predictions can be wrong,
        so do your own research.
      </p>
    </section>
  );
}