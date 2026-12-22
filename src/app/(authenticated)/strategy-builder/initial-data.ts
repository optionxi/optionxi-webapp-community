import { createClient } from "@supabase/supabase-js";
import {
  INDEX_OPTIONS, clampToMarketHours, combine,
  findNearestSnapshotTs, fetchExpiries, fetchChainAtTs, fetchCandles, toDateStr,
  type ChainSnapshot, type Candle,
} from "./queries";

export interface InitialData {
  indexName: string;
  expiries: string[];
  expiryDate: string;
  asOf: string;
  chain: ChainSnapshot;
  candles: Candle[];
  error: string | null;
}

export async function getInitialData(params: { index?: string; date?: string; time?: string }): Promise<InitialData> {
  const indexName = INDEX_OPTIONS.find((i) => i === params.index) ?? INDEX_OPTIONS[0];
  const requested = params.date ? combine(params.date, params.time ?? "15:30") : null;
  const valid = requested && !Number.isNaN(requested.getTime()) ? requested : null;
  let asOf = clampToMarketHours(valid ?? new Date());
  const data: InitialData = {
    indexName, expiries: [], expiryDate: "", asOf: asOf.toISOString(),
    chain: { ts: null, atmStrike: null, rows: [] }, candles: [], error: null,
  };

  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    const [{ expiries }, ts] = await Promise.all([
      fetchExpiries(db, indexName),
      findNearestSnapshotTs(db, indexName, asOf.toISOString()),
    ]);
    // With no date in the URL, open on the latest snapshot (covers weekends and holidays).
    if (!valid && ts) asOf = clampToMarketHours(new Date(ts));
    const date = toDateStr(asOf);
    data.asOf = asOf.toISOString();
    data.expiries = expiries;
    data.expiryDate = expiries.find((d) => d >= date) ?? expiries[expiries.length - 1] ?? "";
    const [chain, candles] = await Promise.all([
      ts && data.expiryDate ? fetchChainAtTs(db, indexName, data.expiryDate, ts) : data.chain,
      fetchCandles(db, indexName, date),
    ]);
    data.chain = chain;
    data.candles = candles;
  } catch (e) {
    data.error = (e as { message?: string }).message ?? String(e);
  }
  return data;
}