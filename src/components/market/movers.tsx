import Link from 'next/link';
import { ContentLayout } from '@/components/admin-panel/content-layout';
import { formatStockDataForChart } from '@/lib/supabaseDB/helper_formatdata';
import { TopGainerLoserData } from '@/datamodels/topgainerloser_model';
import StockSheet from './stock-sheet';
import { FallbackImage } from '../custom/cust_fallback_image';

const VIEWS = [
  { path: '/top-gainers', label: 'Top gainers' },
  { path: '/top-losers', label: 'Top losers' },
  { path: '/top-volume', label: 'Top volume' },
];
const CATEGORIES = [
  { value: 'ALL', label: 'All stocks' },
  { value: 'NIFTY50', label: 'Nifty 50' },
  { value: 'NIFTY200', label: 'Nifty 200' },
];

const num = (v: unknown, digits = 2) =>
  v !== null && v !== '' && Number.isFinite(Number(v))
    ? Number(v).toLocaleString('en-IN', { maximumFractionDigits: digits })
    : String(v ?? '—');

const cleanSymbol = (v: unknown) =>
  String(v ?? '')
    .replace(/^(NSE|BSE):/i, '')
    .replace(/(-EQ|-BE|\.NS|\.BO)$/i, '');

function Sparkline({ values, up }: { values: number[]; up: boolean }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${30 - ((v - min) / range) * 28}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="h-8 w-28">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5"
        vectorEffect="non-scaling-stroke" className={up ? 'text-emerald-600' : 'text-red-600'} />
    </svg>
  );
}

const tab = (active: boolean) =>
  `whitespace-nowrap border-b-2 pb-2 text-sm ${active
    ? 'border-foreground font-semibold'
    : 'border-transparent text-muted-foreground hover:text-foreground'}`;

export default function Movers({ path, category, stocks, failed }: {
  path: string;
  category: string;
  stocks: TopGainerLoserData[];
  failed: boolean;
}) {
  const title = VIEWS.find((v) => v.path === path)!.label;

  return (
    <ContentLayout title={title}>
      <div className="mx-auto max-w-5xl">
        <nav className="flex gap-6 overflow-x-auto border-b">
          {VIEWS.map((v) => (
            <Link key={v.path} href={`${v.path}?category=${category}`} className={tab(v.path === path)}>
              {v.label}
            </Link>
          ))}
        </nav>

        <div className="my-4 inline-flex rounded-md border p-0.5">
          {CATEGORIES.map((c) => (
            <Link key={c.value} href={`${path}?category=${c.value}`} scroll={false} replace
              className={`rounded px-3 py-1 text-sm ${c.value === category ? 'bg-foreground text-background' : 'text-muted-foreground'}`}>
              {c.label}
            </Link>
          ))}
        </div>

        {stocks.length === 0 ? (
          <p className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
            {failed ? 'Couldn’t load market data. Refresh to try again.' : 'No stocks in this list right now.'}
          </p>
        ) : (
          <StockSheet>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-sm tabular-nums">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:font-medium">
                    <th className="text-left">Stock</th>
                    <th className="text-right">Price (₹)</th>
                    <th className="text-right">Change</th>
                    <th className="hidden text-right sm:table-cell">Volume</th>
                    <th className="hidden text-right md:table-cell">vs average</th>
                    <th className="hidden text-right sm:table-cell">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stocks.map((stock) => {
                    const s = formatStockDataForChart(stock);
                    const symbol = cleanSymbol(s.symbol);
                    const name = cleanSymbol(s.stockName);
                    const change = parseFloat(String(s.percentageChange));
                    const up = change >= 0;
                    const ratio = Number(s.volume) / Number(s.smavolume4);
                    return (
                      <tr key={stock.stckname} data-stock={stock.stckname}
                        className="cursor-pointer hover:bg-muted/50 [&>td]:px-4 [&>td]:py-3">
                        <td>
                          <button type="button" className="flex items-center gap-3 text-left">
                            <FallbackImage
                              src={`/assets/stockimages/${symbol}.png`}
                              alt=""
                              width={32}
                              height={32}
                              className="h-8 w-8 shrink-0 rounded-lg"
                            />
                            <span className="min-w-0">
                              <span className="block font-semibold">{symbol}</span>
                              {name && name !== symbol && (
                                <span className="block max-w-[8rem] truncate text-xs text-muted-foreground sm:max-w-[14rem]">
                                  {name}
                                </span>
                              )}
                            </span>
                          </button>
                        </td>
                        <td className="text-right">{num(s.currentPrice)}</td>
                        <td className={`text-right font-medium ${up ? 'text-emerald-600' : 'text-red-600'}`}>
                          {Number.isFinite(change) ? `${up ? '+' : ''}${change.toFixed(2)}%` : '—'}
                        </td>
                        <td className="hidden text-right sm:table-cell">{num(s.volume, 0)}</td>
                        <td className="hidden text-right md:table-cell">
                          {Number.isFinite(ratio) ? `${ratio.toFixed(1)}×` : '—'}
                        </td>
                        <td className="hidden sm:table-cell">
                          <div className="flex justify-end">
                            <Sparkline values={s.performance.map(Number)} up={up} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </StockSheet>
        )}
      </div>
    </ContentLayout>
  );
}