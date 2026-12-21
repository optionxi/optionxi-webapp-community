'use client';

/**
 * OptionXI Tools — single-shelf picker (one file)
 * Next.js App Router + Tailwind + lucide-react + framer-motion
 *   →  npm i lucide-react framer-motion
 *
 * Same bookshelf on every screen size.
 * Desktop: hover / focus pulls a book out. Click opens.
 * Touch:   first tap pulls it out, second tap opens.
 *
 * Data source: getMenuList() → "Trading Tools" group.
 * To add a tool: add it to the menu list, not here.
 */

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Fraunces } from 'next/font/google';
import { ArrowUpRight, Star, type LucideIcon } from 'lucide-react';
import { getMenuList } from '@/lib/menu-list';

const serif = Fraunces({ subsets: ['latin'], display: 'swap' });

/* ────────────────────────────── types ────────────────────────────── */

interface Tool {
  id: string;            // stable key (slug of label)
  title: string;         // display name
  link: string;          // route to open
  icon: LucideIcon;      // lucide icon component
  section: string;       // category used by pills + card header
  desc: string;          // short description on the cover
  tags: string[];        // submenu labels (or fallback)
  color: string;         // accent color (spine + cover tint)
  premium?: boolean;     // shows a star + Premium chip
}

/* ─────────────────────────── palette ─────────────────────────── */

const C = {
  pink: '#D6457F', green: '#1F9D6B', blue: '#2D6CDF',
  amber: '#C98200', violet: '#7A4FD6', sky: '#1596C9',
  red: '#E0533D', indigo: '#5B6EF5', teal: '#0F9E8E', orange: '#D97706',
} as const;

const ACCENTS: string[] = [
  C.pink, C.green, C.blue, C.amber, C.violet, C.sky,
  C.red, C.indigo, C.teal, C.orange,
];

/* ───────────────────── menu → Tool adapter ───────────────────── */

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const DESC_MAP: Record<string, string> = {
  'Strategy Builder': 'Create and backtest custom trading strategies.',
  'Stock performance': 'Track price performance over time.',
  'Top Gainers': 'Stocks with the highest price increase today.',
  'Top Losers': 'Stocks with the biggest price decrease today.',
  'Top Volume': 'Highest trading-volume stocks right now.',
  'Heat Map': 'A visual map of market trends by sector.',
  'Screeners': 'Filter stocks by custom criteria.',
  'Screeners Pro': 'Real-time market opportunities as they appear.',
  'Market Sentiment': 'Analyze market mood and momentum.',
  'Breakouts': 'Stocks breaking through resistance levels.',
  'Stock Alerts': 'Get notified the moment price moves.',
};

const CAT_MAP: Record<string, string> = {
  'Strategy Builder': 'Create',
  'Stock performance': 'Analysis',
  'Top Gainers': 'Analysis',
  'Top Losers': 'Analysis',
  'Top Volume': 'Analysis',
  'Heat Map': 'Visual',
  'Screeners': 'Filter',
  'Screeners Pro': 'Discovery',
  'Market Sentiment': 'Trends',
  'Breakouts': 'Technical',
  'Stock Alerts': 'Alerts',
};

function buildTools(): Tool[] {
  const menuList = getMenuList();
  const group = menuList.find((g) => g.groupLabel === 'Trading Tools');

  return (group?.menus ?? [])
    .filter((m) => m.href !== '' || (m.submenus?.length ?? 0) > 0)
    .map((m, i) => {
      const Icon = m.icon as unknown as LucideIcon;
      const link = m.href || m.submenus?.[0]?.href || '#';
      const subs = (m.submenus ?? []).map((s) => s.label);
      return {
        id: slug(m.label),
        title: m.label,
        link,
        icon: Icon,
        section: CAT_MAP[m.label] ?? 'Tool',
        desc: DESC_MAP[m.label] ?? 'Access trading insights.',
        tags: subs.length ? subs.slice(0, 3) : [CAT_MAP[m.label] ?? 'tool'],
        color: ACCENTS[i % ACCENTS.length],
        premium: /algo|premium|pro/i.test(m.label),
      };
    });
}

/* ─────────────────────────── book ─────────────────────────── */

const H = [212, 228, 206, 222, 232, 210];

// Open-book width: 268px on desktop, never wider than 78% of the viewport on phones.
const OPEN_W = 'min(268px, 78vw)';

function Book({
  tool, i, active, setActive, open,
}: {
  tool: Tool;
  i: number;
  active: boolean;
  setActive: (id: string | null) => void;
  open: (link: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ptr = useRef<'mouse' | 'touch' | 'pen'>('mouse');
  const Icon = tool.icon;

  useEffect(() => {
    if (active && ptr.current !== 'mouse') {
      ref.current?.scrollIntoView({
        behavior: 'smooth', inline: 'center', block: 'nearest',
      });
    }
  }, [active]);

  return (
    <div
      ref={ref}
      data-book
      role="link"
      tabIndex={0}
      aria-label={`${tool.title}. ${tool.desc}`}
      onPointerDown={(e) => (ptr.current = e.pointerType as typeof ptr.current)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(tool.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(tool.id)}
      onBlur={() => setActive(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(tool.link);
        }
      }}
      onClick={() => (ptr.current === 'mouse' || active ? open(tool.link) : setActive(tool.id))}
      style={{
        height: active ? 246 : H[(i * 7 + 3) % H.length],
        width: active ? OPEN_W : 38,
      }}
      className={[
        'relative shrink-0 cursor-pointer select-none overflow-hidden rounded-[4px] outline-none',
        'transition-[width,height,transform,box-shadow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none',
        'focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:focus-visible:ring-white',
        active
          ? '-translate-y-1.5 shadow-[0_18px_28px_-10px_rgba(0,0,0,.5)]'
          : 'shadow-[0_4px_8px_-4px_rgba(0,0,0,.45)]',
      ].join(' ')}
    >
      {/* spine */}
      <div
        aria-hidden
        style={{ background: tool.color }}
        className={`absolute inset-y-0 left-0 flex w-[38px] flex-col items-center justify-between py-2.5 text-white transition-opacity duration-200 ${
          active ? 'opacity-0' : 'opacity-100 delay-150'
        }`}
      >
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/30 via-white/5 to-black/25" />
        <Icon className="relative h-4 w-4" />
        <span
          className={`${serif.className} relative max-h-[152px] overflow-hidden whitespace-nowrap text-[12px] font-semibold tracking-wide [writing-mode:vertical-rl] rotate-180`}
        >
          {tool.title}
        </span>
        <span className="relative h-3.5">
          {tool.premium && <Star className="h-3.5 w-3.5 fill-white" />}
        </span>
      </div>

      {/* cover */}
      <div
        style={{ width: OPEN_W }}
        className={`absolute inset-y-0 left-0 flex bg-white text-zinc-900 ring-1 ring-inset ring-black/10 dark:ring-white/10 transition-opacity duration-300 dark:bg-zinc-900 dark:text-zinc-50 ${
          active ? 'opacity-100 delay-200' : 'pointer-events-none opacity-0'
        }`}
      >
        <span className="w-2.5 shrink-0" style={{ background: tool.color }} />
        <div className="flex min-w-0 flex-1 flex-col p-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white"
              style={{ background: tool.color }}
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {tool.section}
              </p>
              <h3 className={`${serif.className} truncate text-[17px] font-semibold leading-tight`}>
                {tool.title}
              </h3>
            </div>
          </div>

          <p className="mt-2.5 line-clamp-4 text-[12.5px] leading-snug text-zinc-600 dark:text-zinc-300">
            {tool.desc}
          </p>

          <div className="mt-2 flex flex-wrap gap-1">
            {tool.premium && (
              <span className="rounded px-1.5 py-0.5 text-[10.5px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                Premium
              </span>
            )}
            {tool.tags.map((k) => (
              <span
                key={k}
                className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                style={{ background: `${tool.color}1A`, color: tool.color }}
              >
                {k}
              </span>
            ))}
          </div>

          <span
            className="mt-auto inline-flex items-center gap-0.5 text-[12.5px] font-semibold"
            style={{ color: tool.color }}
          >
            Open tool <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── category pills (auto-built) ─────────────── */

function buildPills(tools: Tool[]) {
  const sections = Array.from(new Set(tools.map((t) => t.section)));
  return [
    { label: 'All', sections: undefined as string[] | undefined },
    ...sections.map((s) => ({ label: s, sections: [s] })),
  ];
}

/* ─────────────────────────── shelf ─────────────────────────── */

export function ToolsShelf({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [active, setActive] = useState<string | null>(null);
  const [cat] = useState('All');

  // Build tools from the menu list
  const [TOOLS] = useState<Tool[]>(() => buildTools());
  const [PILLS] = useState(() => buildPills(TOOLS));

  // tap outside closes the open book (touch)
  useEffect(() => {
    const f = (e: PointerEvent) =>
      !(e.target as HTMLElement).closest('[data-book]') && setActive(null);
    document.addEventListener('pointerdown', f);
    return () => document.removeEventListener('pointerdown', f);
  }, []);

  const pill = PILLS.find((p) => p.label === cat) ?? PILLS[0];
  const shown = pill.sections
    ? TOOLS.filter((t) => pill.sections!.includes(t.section))
    : TOOLS;

  const open = (link: string) => router.push(link);

  return (
    <motion.section
      aria-label="Tools"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`w-full ${className}`}
    >
      <div className="mb-1 flex items-baseline justify-between gap-4 px-1">
        <h2 className={`${serif.className} text-xl font-semibold tracking-tight`}>Tools</h2>
        <p className="text-right text-xs text-zinc-500 dark:text-zinc-400">
          <span className="hidden [@media(hover:hover)]:inline">
            Hover a book to peek inside.
          </span>
          <span className="[@media(hover:hover)]:hidden">
            Tap a book to peek, tap again to open.
          </span>
        </p>
      </div>

      {/* shelf body — same on all screen sizes, scrolls sideways when it doesn't fit */}
      <div className="flex h-[272px] items-end gap-[3px] overflow-x-auto overflow-y-hidden px-1 pt-5 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span aria-hidden className="flex-1" />
        {shown.map((tool, i) => (
          <Book
            key={tool.id}
            tool={tool}
            i={i}
            active={active === tool.id}
            setActive={setActive}
            open={open}
          />
        ))}
        <span aria-hidden className="flex-1" />
      </div>

      {/* hairline shelf */}
      <div className="h-[3px] rounded-full bg-gradient-to-r from-transparent via-zinc-400/70 to-transparent shadow-[0_10px_16px_-6px_rgba(0,0,0,.25)] dark:via-zinc-500/60" />
    </motion.section>
  );
}

/* ─────────────────────────── page ─────────────────────────── */

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <ToolsShelf />
    </div>
  );
}