import type { SupabaseClient } from "@supabase/supabase-js";

export interface Leg {
  ltp: number; volume: number; oi: number; oiChange: number; iv: number;
  delta: number; gamma: number; theta: number; vega: number; pop: number;
  bid: number; ask: number;
}
export interface Strike { strike: number; call?: Leg; put?: Leg; lotSize: number }
export interface Chain {
  symbol: string; expiry: string; expiries: string[]; spot: number;
  strikes: Strike[]; error?: string;
}

export async function getChain(db: SupabaseClient, symbol: string, wanted?: string): Promise<Chain> {
  const empty: Chain = { symbol, expiry: "", expiries: [], spot: 0, strikes: [] };
  try {
    // One small query per expiry, so a large first expiry can't hide the later ones
    const expiries: string[] = [];
    let spot = 0;
    for (let i = 0; i < 12; i++) {
      let q = db.from("option_chain").select("expiry_date, spot_price").eq("underlying_symbol", symbol);
      if (i) q = q.gt("expiry_date", expiries[i - 1]);
      const { data, error } = await q.order("expiry_date").limit(1);
      if (error) throw error;
      if (!data?.length) break;
      expiries.push(data[0].expiry_date);
      spot ||= data[0].spot_price;
    }
    if (!expiries.length) return { ...empty, error: `No data for ${symbol}` };

    const expiry = wanted && expiries.includes(wanted) ? wanted : expiries[0];
    const { data, error } = await db.from("option_chain").select("*")
      .eq("underlying_symbol", symbol).eq("expiry_date", expiry).order("strike_price");
    if (error) throw error;

    const map = new Map<number, Strike>();
    for (const r of data ?? []) {
      spot = r.spot_price || spot;
      const s: Strike = map.get(r.strike_price) ?? { strike: r.strike_price, lotSize: r.lot_size || 1 };
      s[r.option_type === "CE" ? "call" : "put"] = {
        ltp: r.ltp ?? 0, volume: r.volume ?? 0, oi: r.oi ?? 0, oiChange: r.oi_change ?? 0,
        iv: r.iv ?? 0, delta: r.delta ?? 0, gamma: r.gamma ?? 0, theta: r.theta ?? 0,
        vega: r.vega ?? 0, pop: r.pop ?? 0, bid: r.bid_price ?? 0, ask: r.ask_price ?? 0,
      };
      map.set(r.strike_price, s);
    }
    const all = [...map.values()];
    const atm = atmIndex(all, spot);
    return { symbol, expiry, expiries, spot, strikes: all.slice(Math.max(0, atm - 50), atm + 51) };
  } catch (e) {
    return { ...empty, error: (e as { message?: string }).message ?? "Couldn't load the option chain" };
  }
}

export function atmIndex(strikes: Strike[], spot: number) {
  return strikes.reduce((best, s, i) =>
    Math.abs(s.strike - spot) < Math.abs(strikes[best].strike - spot) ? i : best, 0);
}