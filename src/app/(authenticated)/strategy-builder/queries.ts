import type { SupabaseClient } from "@supabase/supabase-js";

/* ────────────────────────────────────────────────────────────────────────
   Types
   ──────────────────────────────────────────────────────────────────────── */

export type OptionType = "CE" | "PE";
export type LegAction = "BUY" | "SELL";

/** Row shape matching public.index_optionchain_historical */
export interface OptionChainRow {
  id: number;
  index_name: string;
  ts: string;
  expiry_date: string | null;
  atm_strike: number | null;
  strike_price: number | null;
  option_type: OptionType;
  ltp: number | null;
  close_price: number | null;
  bid_price: number | null;
  ask_price: number | null;
  oi: number | null;
  prev_oi: number | null;
  volume: number | null;
  iv: number | null;
}

export interface ChainStrikeRow {
  strike: number;
  ce: OptionChainRow | null;
  pe: OptionChainRow | null;
}

export interface ChainSnapshot {
  ts: string | null;
  atmStrike: number | null;
  rows: ChainStrikeRow[];
}

/** A single leg the user has added to the strategy. Local-only, in-memory. */
export interface Leg {
  legId: string;
  strike: number;
  optionType: OptionType;
  action: LegAction;
  lots: number;
  entryPrice: number;
  entryIv: number | null;
  entryTs: string;
  entryExpiry: string | null;
  currentPrice: number | null;
  currentIv: number | null;
  currentTs: string | null;
  stale: boolean;
}

/** Row shape matching public.nifty_ohlcv */
export interface Candle {
  ts: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
}

export const INDEX_OPTIONS = ["NIFTY", "BANKNIFTY"] as const;

/** Lot sizes are fixed for now — not user-editable. */
export const LOT_SIZE: Record<string, number> = {
  NIFTY: 65,
  BANKNIFTY: 30,
};

export const RISK_FREE_RATE = 0.065; // flat assumption, used only for Greeks / repricing

/** Fixed chain window — no longer user-adjustable. */
export const STRIKE_SPAN = 15;

/** Session bounds — index derivatives only trade within these hours. */
export const MARKET_OPEN = { h: 9, m: 15 };
export const MARKET_CLOSE = { h: 15, m: 30 };

export const IST_MS = 330 * 60_000;
/** A Date whose UTC fields read as Indian wall-clock time. */
export const ist = (d: Date) => new Date(d.getTime() + IST_MS);

export function clampToMarketHours(d: Date): Date {
  const w = ist(d);
  const min = w.getUTCHours() * 60 + w.getUTCMinutes();
  if (min < 555) w.setUTCHours(9, 15, 0, 0);
  else if (min > 930) w.setUTCHours(15, 30, 0, 0);
  else w.setUTCSeconds(0, 0);
  return new Date(w.getTime() - IST_MS);
}
export const toDateStr = (d: Date) => ist(d).toISOString().slice(0, 10);
export const toTimeStr = (d: Date) => ist(d).toISOString().slice(11, 16);
export const combine = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);

/* ────────────────────────────────────────────────────────────────────────
   Supabase queries (all read-only)
   ──────────────────────────────────────────────────────────────────────── */

export const CHAIN_TABLE = "index_optionchain_historical";
export const CANDLE_TABLE = "nifty_ohlcv";

/**
 * Snapshots are whatever timestamps happen to exist in the historical table.
 * Given a target instant we find the closest actual snapshot: first look
 * at-or-before the target, then fall back to the closest one after it.
 */
export async function findNearestSnapshotTs(db: SupabaseClient, indexName: string, targetIso: string): Promise<string | null> {
  const before = await db
    .from(CHAIN_TABLE)
    .select("ts")
    .eq("index_name", indexName)
    .lte("ts", targetIso)
    .order("ts", { ascending: false })
    .limit(1);
  if (before.error) throw before.error;
  if (before.data && before.data.length > 0) return before.data[0].ts as string;

  const after = await db
    .from(CHAIN_TABLE)
    .select("ts")
    .eq("index_name", indexName)
    .gt("ts", targetIso)
    .order("ts", { ascending: true })
    .limit(1);
  if (after.error) throw after.error;
  if (after.data && after.data.length > 0) return after.data[0].ts as string;

  return null;
}

/** List distinct expiry dates available for an index. */
export async function fetchExpiries(db: SupabaseClient, indexName: string): Promise<{ expiries: string[]; latestDate: string | null }> {
  const { data, error } = await db.rpc("get_index_expiries", { p_index_name: indexName });
  if (error) throw error;
  const expiries = (data ?? []).map((r: { expiry_date: string }) => r.expiry_date);
  return { expiries, latestDate: null };
}

/** Fetch the full CE/PE chain for a given index+expiry at a specific snapshot ts. */
export async function fetchChainAtTs(db: SupabaseClient, indexName: string, expiryDate: string, ts: string): Promise<ChainSnapshot> {
  const { data, error } = await db
    .from(CHAIN_TABLE)
    .select("*")
    .eq("index_name", indexName)
    .eq("expiry_date", expiryDate)
    .eq("ts", ts)
    .order("strike_price", { ascending: true });
  if (error) throw error;

  const rows = (data ?? []) as OptionChainRow[];
  const byStrike = new Map<number, ChainStrikeRow>();
  let atmStrike: number | null = null;

  for (const row of rows) {
    if (row.strike_price == null) continue;
    if (row.atm_strike != null) atmStrike = row.atm_strike;
    const strike = Number(row.strike_price);
    const existing = byStrike.get(strike) ?? { strike, ce: null, pe: null };
    if (row.option_type === "CE") existing.ce = row;
    if (row.option_type === "PE") existing.pe = row;
    byStrike.set(strike, existing);
  }

  const sorted = Array.from(byStrike.values()).sort((a, b) => a.strike - b.strike);
  return { ts: rows.length ? ts : null, atmStrike, rows: sorted };
}

/** Look up a single strike/option_type's row at (or before) a given ts, for repricing a leg. */
export async function fetchLegPrice(db: SupabaseClient, 
  indexName: string,
  expiryDate: string | null,
  strike: number,
  optionType: OptionType,
  ts: string
): Promise<{ price: number | null; iv: number | null; ts: string | null }> {
  let query = db
    .from(CHAIN_TABLE)
    .select("ltp, close_price, iv, ts")
    .eq("index_name", indexName)
    .eq("strike_price", strike)
    .eq("option_type", optionType)
    .lte("ts", ts)
    .order("ts", { ascending: false })
    .limit(1);
  if (expiryDate) query = query.eq("expiry_date", expiryDate);

  const { data, error } = await query;
  if (error) throw error;
  if (data && data.length > 0) {
    const row = data[0];
    const price = row.ltp ?? row.close_price ?? null;
    return {
      price: price != null ? Number(price) : null,
      iv: row.iv != null ? Number(row.iv) : null,
      ts: row.ts as string,
    };
  }
  return { price: null, iv: null, ts: null };
}

/** Fetch the session's 5-minute candles for an index on a given calendar date. */
export async function fetchCandles(db: SupabaseClient, symbol: string, dateStr: string): Promise<Candle[]> {
  const dayStart = new Date(`${dateStr}T00:00:00+05:30`).toISOString();
  const dayEnd = new Date(`${dateStr}T23:59:59+05:30`).toISOString();
  const { data, error } = await db
    .from(CANDLE_TABLE)
    .select("ts, open, high, low, close, volume")
    .eq("symbol", symbol)
    .gte("ts", dayStart)
    .lte("ts", dayEnd)
    .order("ts", { ascending: true })
    .limit(300);
  if (error) throw error;
  return (data ?? [])
    .filter((r) => r.open != null && r.high != null && r.low != null && r.close != null)
    .map((r) => ({
      ts: r.ts as string,
      open: Number(r.open),
      high: Number(r.high),
      low: Number(r.low),
      close: Number(r.close),
      volume: r.volume != null ? Number(r.volume) : null,
    }));
}