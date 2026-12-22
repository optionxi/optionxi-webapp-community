import { createClient } from '@supabase/supabase-js'

export const supabasePublic = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export async function getSectors(): Promise<string[]> {
  const { data, error } = await supabasePublic().from('sector_summary').select('sec').order('sec')
  if (error) throw new Error(`Sector fetch failed: ${error.message}`)
  return data.map((r) => r.sec as string)
}