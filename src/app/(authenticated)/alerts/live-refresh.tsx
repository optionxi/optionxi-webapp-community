'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { subscribeToAlerts } from '@/lib/supabaseDB/supabase_alerts'

/** Re-runs the server component when a matching alert arrives. */
export default function LiveRefresh({ symbol }: { symbol?: string }) {
  const router = useRouter()
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const unsubscribe = subscribeToAlerts((a) => {
      if (symbol && a.symbol !== symbol) return
      clearTimeout(timer)
      timer = setTimeout(() => router.refresh(), 1000)
    })
    return () => { clearTimeout(timer); unsubscribe() }
  }, [symbol, router])
  return null
}