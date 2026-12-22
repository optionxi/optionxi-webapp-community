import Movers from '@/components/market/movers';
import { fetchTopVolumeData } from '@/lib/supabaseDB/supabase_topvolume';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category = 'ALL' } = await searchParams;
  const { data, error } = await fetchTopVolumeData(category);
  if (error) console.error('top-volume:', error);

  return <Movers path="/top-volume" category={category} stocks={data ?? []} failed={!!error} />;
}