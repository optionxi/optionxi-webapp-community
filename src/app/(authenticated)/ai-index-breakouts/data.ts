import { createClient } from "@supabase/supabase-js";

export type Pick = {
  id: number; symbol: string; snapshot_time: string;
  sentiment: string | null; close: number | null; description: string | null;
};
type Candle = { symbol: string; ts: string; close: number };
export type Breakout = { id: number; time: string; at: number; up: boolean; price: number | null; note: string };
export type Group = {
  symbol: string; sentiment: string; start: number | null; latest: number | null;
  change: number | null; breakouts: Breakout[]; candles: { at: number; close: number }[];
};

const NAMES: Record<string, string> = { NIFTY50: "NIFTY", NIFTYBANK: "BANKNIFTY" };

export const todayIST = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const formatTime = (value: string | number) =>
  new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true,
  });

export async function getBreakouts(date: string): Promise<Group[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  // Explicit IST bounds, because the server usually runs in UTC
  const from = `${date}T00:00:00+05:30`;
  const to = `${date}T23:59:59.999+05:30`;

  const [picks, candles] = await Promise.all([
    supabase.from("ai_picked_index").select("*")
      .gte("snapshot_time", from).lte("snapshot_time", to).order("snapshot_time"),
    supabase.from("nifty_ohlcv").select("symbol, ts, close")
      .in("symbol", ["NIFTY", "BANKNIFTY"]).gte("ts", from).lte("ts", to).order("ts"),
  ]);
  if (picks.error) throw new Error(picks.error.message);
  if (candles.error) throw new Error(candles.error.message);

  const bySymbol = new Map<string, Pick[]>();
  for (const p of picks.data as Pick[]) {
    const name = NAMES[p.symbol] ?? p.symbol;
    bySymbol.set(name, [...(bySymbol.get(name) ?? []), p]);
  }

  return [...bySymbol].map(([symbol, list]) => {
    const series = (candles.data as Candle[])
      .filter((c) => c.symbol === symbol)
      .map((c) => ({ at: Date.parse(c.ts), close: c.close }));
    const start = list[0].close;
    const latest = series.at(-1)?.close ?? null;
    return {
      symbol,
      sentiment: list[0].sentiment ?? "Neutral",
      start,
      latest,
      change: start != null && latest != null ? latest - start : null,
      candles: series,
      breakouts: list.map((p) => {
        const time = Date.parse(p.snapshot_time);
        return {
          id: p.id,
          time: p.snapshot_time,
          // Snap to the candle at or before the pick so its marker always draws
          at: (series.findLast((c) => c.at <= time) ?? series[0])?.at ?? time,
          up: p.description?.toLowerCase().includes("high") ?? false,
          price: p.close,
          note: p.description ?? "",
        };
      }),
    };
  });
}