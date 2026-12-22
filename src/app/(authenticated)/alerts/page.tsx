import type { Metadata } from 'next'
import { ContentLayout } from '@/components/admin-panel/content-layout'
import AlertsView from './alerts-view'
import { parseFilters, type SearchParams } from './alerts-params'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Stock Alerts - OptionXi', description: 'Latest bullish and bearish stock alerts' }

export default async function AlertsPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams)
  return (
    <ContentLayout title="Alerts">
      <AlertsView base="/alerts" filters={filters} />
    </ContentLayout>
  )
}