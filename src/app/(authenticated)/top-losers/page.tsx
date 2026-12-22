import Movers from '@/components/market/movers';
import { fetchTopLosersData } from '@/lib/supabaseDB/supabase_toplosers';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category = 'ALL' } = await searchParams;
  const { data, error } = await fetchTopLosersData(category);
  if (error) console.error('top-losers:', error);

  return <Movers path="/top-losers" category={category} stocks={data ?? []} failed={!!error} />;
}