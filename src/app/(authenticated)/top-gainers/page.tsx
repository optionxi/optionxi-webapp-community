import Movers from '@/components/market/movers';
import { fetchTopGainersData } from '@/lib/supabaseDB/supabase_topgainers';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category = 'ALL' } = await searchParams;
  const { data, error } = await fetchTopGainersData(category);
  if (error) console.error('top-gainers:', error);

  return <Movers path="/top-gainers" category={category} stocks={data ?? []} failed={!!error} />;
}