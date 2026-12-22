// Server only: imported by server components, never by client files.
export type Signal = "Bull" | "Bear" | "Neutral";

export interface AtlasOutput {
  id: number | string;
  created_at: string;
  type: Signal;
  probability: number;
  shortterm: Signal;
  longterm: Signal;
  advancing: number;
  declining: number;
  upbreakout: string | boolean;
  lowbreakout: string | boolean;
  "Postive Indicators": number;
  "Negative Indicators": number;
  "Neutral Indicators": number;
  "Postive Indicators List": string;
  "Negative Indicators List": string;
  "Neutral Indicators List": string;
}

export interface Filters {
  signal: "All" | "Bull" | "Bear";
  date: string; // yyyy-mm-dd or ""
  strong: boolean;
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

const TABLE = "atlas_output";
export const PAGE_SIZE = 10;
const TZ = "Asia/Kolkata";

export function parseFilters(sp: SearchParams): Filters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const signal = one("signal");
  const date = one("date") ?? "";
  return {
    signal: signal === "Bull" || signal === "Bear" ? signal : "All",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) ? date : "",
    strong: one("strong") !== "0",
    page: Math.max(1, Math.floor(Number(one("page"))) || 1),
  };
}

export function hrefFor(current: Filters, patch: Partial<Filters>) {
  const f = { ...current, page: 1, ...patch };
  const q = new URLSearchParams();
  if (f.signal !== "All") q.set("signal", f.signal);
  if (f.date) q.set("date", f.date);
  if (!f.strong) q.set("strong", "0");
  if (f.page > 1) q.set("page", String(f.page));
  return q.size ? `?${q}` : "?";
}

export async function getAtlas(f: Filters): Promise<{ data: AtlasOutput[]; count: number }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing");

  const q = new URLSearchParams({ select: "*", order: "timeinmill.desc" });
  if (f.signal !== "All") q.set("type", `eq.${f.signal}`);
  if (f.strong) q.set("probability", "gt.50");
  if (f.date) {
    const start = new Date(`${f.date}T00:00:00+05:30`);
    q.append("created_at", `gte.${start.toISOString()}`);
    q.append("created_at", `lt.${new Date(start.getTime() + 86_400_000).toISOString()}`);
  }
  const from = (f.page - 1) * PAGE_SIZE;

  const res = await fetch(`${url}/rest/v1/${TABLE}?${q}`, {
    cache: "no-store",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: "count=exact",
      Range: `${from}-${from + PAGE_SIZE - 1}`,
    },
  });
  if (res.status === 416) return { data: [], count: 0 }; // page past the end
  if (!res.ok) throw new Error(`Atlas request failed (${res.status})`);

  const count = Number(res.headers.get("content-range")?.split("/")[1]) || 0;
  return { data: await res.json(), count };
}

export function parseList(value: unknown): [string, string][] {
  try {
    const obj = typeof value === "string" ? JSON.parse(value.replace(/'/g, '"')) : value;
    return Object.entries(obj ?? {}).map(([k, v]) => [k.replace(/Web_|_/g, " ").trim(), String(v)]);
  } catch {
    return [];
  }
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...o }).format(new Date(iso));

export const dayLabel = (iso: string) =>
  fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const timeLabel = (iso: string) => fmt(iso, { hour: "numeric", minute: "2-digit" });