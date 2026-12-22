import { notFound, redirect } from "next/navigation";
import { fetchScreeners } from "@/lib/supabaseDB/supabase_screeners";
import { fetchScreenerResults } from "@/lib/supabaseDB/supabase_screener_result";
import ScannerDetail from "./scanner-detail";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const toSlug = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

interface Props {
  params: Promise<{ scanname: string }>;
  searchParams: Promise<{ category?: string; page?: string; sort?: string; q?: string }>;
}

export default async function ScannerDetailPage({ params, searchParams }: Props) {
  const { scanname } = await params;
  const query = await searchParams;

  const category = query.category === "bearish" ? "bearish" : "bullish";
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const sort = query.sort === "asc" ? "asc" : "desc";
  const search = query.q ?? "";

  const [bullish, bearish] = await Promise.all([
    fetchScreeners("bullish"),
    fetchScreeners("bearish"),
  ]);
  const screeners = category === "bearish" ? bearish : bullish;
  if (screeners.length === 0) notFound();

  const screener = screeners.find((s) => toSlug(s.name) === decodeURIComponent(scanname));
  if (!screener) redirect(`/screeners/${toSlug(screeners[0].name)}?category=${category}`);

  const { results, total } = await fetchScreenerResults({
    screenerId: screener.id,
    page,
    pageSize: PAGE_SIZE,
    search,
    sortBy: sort,
  });

  return (
    <ScannerDetail
      category={category}
      screener={screener}
      bullish={bullish}
      bearish={bearish}
      stocks={results}
      total={total}
      pageSize={PAGE_SIZE}
      page={page}
      sort={sort}
      search={search}
    />
  );
}
