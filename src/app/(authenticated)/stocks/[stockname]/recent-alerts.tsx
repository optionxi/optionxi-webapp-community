"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Bell, BellOff, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";

export type AlertRow = {
  id: string | number;
  createdAt: string;
  sentiment: string;
  text: string;
};

type Props = { symbol: string; alerts: AlertRow[] | null; serverNow: number };

const TZ = "Asia/Kolkata";

// Timestamps without an offset are treated as UTC.
const parse = (v: string) =>
  new Date(/(Z|[+-]\d{2}(:?\d{2})?)$/i.test(v) || !v.includes(":") ? v : `${v.replace(" ", "T")}Z`);

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const clock = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TZ });
const longDay = (d: Date) =>
  d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: TZ });

function dayLabel(d: Date, now: number) {
  if (dayKey(d) === dayKey(new Date(now))) return "Today";
  if (dayKey(d) === dayKey(new Date(now - 86_400_000))) return "Yesterday";
  return longDay(d);
}

function timeAgo(d: Date, now: number) {
  const min = Math.max(0, Math.floor((now - d.getTime()) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  const months = Math.floor(days / 30);
  if (days < 365) return `${months} ${months === 1 ? "month" : "months"} ago`;
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

function moodOf(sentiment: string) {
  const s = sentiment.toLowerCase();
  if (/bull|positive|buy/.test(s))
    return { label: "Positive signal", Icon: TrendingUp, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10" };
  if (/bear|negative|sell/.test(s))
    return { label: "Negative signal", Icon: TrendingDown, color: "text-rose-600 dark:text-rose-400", bg: "bg-rose-500/10" };
  return { label: "Price activity", Icon: Activity, color: "text-muted-foreground", bg: "bg-muted" };
}

export function RecentAlerts({ symbol, alerts, serverNow }: Props) {
  // Start from the server's clock so hydration matches, then tick.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  const groups = new Map<string, (AlertRow & { at: Date })[]>();
  (alerts ?? [])
    .map((a) => ({ ...a, at: parse(a.createdAt) }))
    .filter((a) => !Number.isNaN(a.at.getTime()))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .forEach((a) => {
      const key = dayKey(a.at);
      groups.set(key, [...(groups.get(key) ?? []), a]);
    });

  const latest = Array.from(groups.values())[0]?.[0];

  return (
    <section id="alerts" className="scroll-mt-32 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Bell className="h-5 w-5" /> Recent alerts
          </h2>
          {latest && (
            <p className="mt-1 text-sm text-muted-foreground" suppressHydrationWarning>
              Latest {timeAgo(latest.at, now)}
            </p>
          )}
        </div>
        <Link href={`/alerts/${encodeURIComponent(symbol)}`} className="flex shrink-0 items-center gap-1 text-sm font-medium hover:underline">
          View all alerts <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {groups.size === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          <BellOff className="mx-auto mb-2 h-6 w-6" />
          {alerts ? `No alerts for ${symbol} yet.` : "Alerts could not load. Refresh to try again."}
        </div>
      ) : (
        Array.from(groups).map(([key, list]) => (
          <div key={key} className="mt-5">
            <h3 className="text-sm font-medium text-muted-foreground" suppressHydrationWarning>
              {dayLabel(list[0].at, now)}
            </h3>
            <ol className="mt-2">
              {list.map((a, i) => {
                const { label, Icon, color, bg } = moodOf(a.sentiment);
                return (
                  <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < list.length - 1 && <span aria-hidden className="absolute bottom-0 left-5 top-10 w-px bg-border" />}
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg} ${color}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className={`font-medium ${color}`}>{label}</p>
                        <time
                          dateTime={a.at.toISOString()}
                          title={`${longDay(a.at)}, ${clock(a.at)} IST`}
                          className="text-sm tabular-nums"
                          suppressHydrationWarning
                        >
                          {clock(a.at)}
                          <span className="ml-2 text-muted-foreground" suppressHydrationWarning>
                            {timeAgo(a.at, now)}
                          </span>
                        </time>
                      </div>
                      {a.text && <p className="mt-1 break-words text-sm text-muted-foreground">{a.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}