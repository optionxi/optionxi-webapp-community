import { Suspense } from "react";
import Link from "next/link";
import {
  Activity, AlertCircle, ArrowDownCircle, ArrowUpCircle, ChevronDown, ChevronLeft, ChevronRight,
  Flame, Minus, MinusCircle, MoveDownRight, MoveUpRight, Radar, SearchX, TrendingDown, TrendingUp,
} from "lucide-react";
import {
  PAGE_SIZE, dayLabel, getAtlas, hrefFor, parseList, timeLabel,
  type AtlasOutput, type Filters, type Signal,
} from "./atlas-helpers";
import { DatePicker, LiveRefresh, Modal } from "./atlas-client";

const TONE = {
  Bull: { Icon: TrendingUp, text: "text-emerald-600 dark:text-emerald-400", edge: "border-l-emerald-500", word: "Bullish" },
  Bear: { Icon: TrendingDown, text: "text-rose-600 dark:text-rose-400", edge: "border-l-rose-500", word: "Bearish" },
  Neutral: { Icon: Minus, text: "text-amber-600 dark:text-amber-400", edge: "border-l-amber-500", word: "Neutral" },
};
const tone = (s: Signal) => TONE[s] ?? TONE.Neutral;

function Trend({ label, value }: { label: string; value: Signal }) {
  const t = tone(value);
  return (
    <span className="flex items-center gap-1.5 text-sm">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <t.Icon className={`h-4 w-4 ${t.text}`} aria-hidden />
      <span className="font-medium">{t.word}</span>
    </span>
  );
}

function SignalCard({ output }: { output: AtlasOutput }) {
  const t = tone(output.type);
  const parts = [
    { name: "Positive", n: output["Postive Indicators"], color: "bg-emerald-500" },
    { name: "Neutral", n: output["Neutral Indicators"], color: "bg-amber-400" },
    { name: "Negative", n: output["Negative Indicators"], color: "bg-rose-500" },
  ];
  const total = parts.reduce((sum, p) => sum + p.n, 0) || 1;
  const up = String(output.upbreakout) === "true";
  const low = String(output.lowbreakout) === "true";
  const badge = "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";

  return (
    <article className={`rounded-xl border border-l-4 ${t.edge} bg-white p-4 dark:bg-slate-900`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className={`w-24 shrink-0 text-2xl font-semibold tabular-nums ${t.text}`} title="Probability">
          {Number(output.probability).toFixed(1)}%
        </p>
        <h3 className="flex items-center gap-1.5 font-semibold">
          <t.Icon className={`h-4 w-4 ${t.text}`} aria-hidden />
          {t.word}
        </h3>
        <time dateTime={output.created_at} className="text-sm text-slate-500">
          {timeLabel(output.created_at)}
        </time>
        {up && <span className={`${badge} bg-emerald-500/10 text-emerald-600`}><MoveUpRight className="h-3 w-3" />Up breakout</span>}
        {low && <span className={`${badge} bg-rose-500/10 text-rose-600`}><MoveDownRight className="h-3 w-3" />Low breakout</span>}
        <div className="ml-auto">
          <Modal title={`${t.word} signal details`}>
            <AtlasDetail output={output} />
          </Modal>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-3">
        <Trend label="Short term" value={output.shortterm} />
        <Trend label="Long term" value={output.longterm} />
        <div className="flex items-center gap-3 sm:ml-auto">
          <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden>
            {parts.map((p) => (
              <div key={p.name} className={p.color} style={{ width: `${(p.n / total) * 100}%` }} />
            ))}
          </div>
          <ul className="flex gap-2 text-xs font-medium tabular-nums">
            {parts.map((p) => (
              <li key={p.name} title={`${p.name} indicators`} className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${p.color}`} aria-hidden />
                <span className="sr-only">{p.name}</span>
                {p.n}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

function AtlasDetail({ output }: { output: AtlasOutput }) {
  const stats = [
    ["Probability", `${Number(output.probability).toFixed(1)}%`, ""],
    ["Advancing", output.advancing, "text-emerald-600"],
    ["Declining", output.declining, "text-rose-600"],
  ] as const;
  const groups = [
    { name: "Positive", list: output["Postive Indicators List"], Icon: ArrowUpCircle, color: "text-emerald-500", open: true },
    { name: "Negative", list: output["Negative Indicators List"], Icon: ArrowDownCircle, color: "text-rose-500", open: false },
    { name: "Neutral", list: output["Neutral Indicators List"], Icon: MinusCircle, color: "text-amber-500", open: false },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">{dayLabel(output.created_at)}, {timeLabel(output.created_at)}</p>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([label, value, color]) => (
          <div key={label} className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className={`text-xl font-semibold tabular-nums ${color}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {groups.map(({ name, list, Icon, color, open }) => {
        const items = parseList(list);
        return (
          <details key={name} open={open} className="group rounded-xl border">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-medium">
              <Icon className={`h-5 w-5 ${color}`} aria-hidden />
              {name} indicators ({items.length})
              <ChevronDown className="ml-auto h-4 w-4 group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="grid gap-x-4 px-3 pb-3 text-sm sm:grid-cols-2">
              {items.map(([k, v]) => (
                <li key={k} className="flex justify-between gap-2 border-t py-1.5">
                  <span>{k}</span><strong className="tabular-nums">{v}</strong>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

const TABS = [
  { value: "All", label: "All", Icon: Activity },
  { value: "Bull", label: "Bullish", Icon: TrendingUp },
  { value: "Bear", label: "Bearish", Icon: TrendingDown },
] as const;

function AtlasFilters({ filters }: { filters: Filters }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {TABS.map(({ value, label, Icon }) => (
          <Link
            key={value}
            href={hrefFor(filters, { signal: value })}
            aria-current={filters.signal === value ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
              filters.signal === value ? "bg-white shadow-sm dark:bg-slate-950" : "text-slate-500"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={hrefFor(filters, { strong: !filters.strong })}
          aria-pressed={filters.strong}
          role="button"
          className={`flex items-center gap-1.5 rounded-lg border h-9 px-3 text-sm font-medium ${
            filters.strong ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : ""
          }`}
        >
          <Flame className="h-4 w-4" aria-hidden /> Strong trend only
        </Link>
        <DatePicker value={filters.date} />
      </div>
    </div>
  );
}

export default function AtlasSection({ filters }: { filters: Filters }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Radar className="h-6 w-6 text-indigo-500" aria-hidden />
            Atlas signals
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Times are in IST.</p>
        </div>
        <LiveRefresh />
      </header>

      <AtlasFilters filters={filters} />
      <Suspense key={hrefFor(filters, { page: filters.page })} fallback={<RowsSkeleton />}>
        <AtlasRows filters={filters} />
      </Suspense>
    </div>
  );
}

async function AtlasRows({ filters }: { filters: Filters }) {
  const result = await getAtlas(filters).catch((e) => {
    console.error(e);
    return null;
  });
  if (!result) {
    return (
      <div role="alert" className="mx-auto max-w-md space-y-3 rounded-2xl border border-rose-500/40 p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" aria-hidden />
        <p className="font-medium">Atlas signals could not be loaded</p>
        <div className="flex justify-center"><LiveRefresh /></div>
      </div>
    );
  }
  const { data, count } = result;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const days = new Map<string, AtlasOutput[]>();
  for (const item of data) {
    const day = dayLabel(item.created_at);
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  const pageBtn = "inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium";

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {count} {count === 1 ? "signal matches" : "signals match"} your filters.
      </p>
      {data.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-12 text-center">
          <SearchX className="mx-auto h-8 w-8 text-slate-400" aria-hidden />
          <p className="mt-3 font-medium">No signals match these filters</p>
          <Link href="?strong=0" className="mt-2 inline-block text-sm text-indigo-600 underline dark:text-indigo-400">
            Show all signals
          </Link>
        </div>
      ) : (
        [...days].map(([day, items]) => (
          <section key={day} className="space-y-3">
            <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">{day}</h2>
            {items.map((output) => (
              <SignalCard key={output.id} output={output} />
            ))}
          </section>
        ))
      )}

      <nav aria-label="Pagination" className="flex items-center justify-between">
        {filters.page > 1 ? (
          <Link className={pageBtn} href={hrefFor(filters, { page: filters.page - 1 })}>
            <ChevronLeft className="h-4 w-4" /> Previous
          </Link>
        ) : <span />}
        <span className="text-sm tabular-nums">Page {filters.page} of {totalPages}</span>
        {filters.page < totalPages ? (
          <Link className={pageBtn} href={hrefFor(filters, { page: filters.page + 1 })}>
            Next <ChevronRight className="h-4 w-4" />
          </Link>
        ) : <span />}
      </nav>
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading signals">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-[105px] animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}