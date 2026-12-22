import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const INDEX_TABLES = {
  NIFTY50: 'index_nifty50_stocks',
  NIFTY200: 'index_nifty200_stocks',
};

// "NSE:BAJAJ-AUTO-EQ" -> "BAJAJ-AUTO"
export const toTicker = (s: string) =>
  s.trim().toUpperCase().replace(/^.*:/, '').replace(/-(EQ|BE)$/, '');

export async function fetchIndexSets(): Promise<Record<string, Set<string>>> {
  const entries = await Promise.all(
    Object.entries(INDEX_TABLES).map(async ([name, table]) => {
      const { data, error } = await supabase.from(table).select('symbol');
      if (error) throw new Error(`${name} fetch failed: ${error.message}`);
      return [name, new Set(data.map((r) => toTicker(r.symbol)))] as const;
    })
  );
  return Object.fromEntries(entries);
}