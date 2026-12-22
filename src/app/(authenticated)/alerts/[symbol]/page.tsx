import Link from 'next/link'
import { ContentLayout } from '@/components/admin-panel/content-layout'
import { FallbackImage } from '@/components/custom/cust_fallback_image'
import AlertsView from '../alerts-view'
import { parseFilters, type SearchParams } from '../alerts-params'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ symbol: string }>; searchParams: SearchParams }

export async function generateMetadata({ params }: Props) {
  const { symbol: raw } = await params
  const symbol = decodeURIComponent(raw)
  const title = `${symbol} Alerts - OptionXi`
  const description = `Bullish and bearish alerts for ${symbol}`
  return {
    title,
    description,
    openGraph: { title, description, url: `https://app.optionxi.com/alerts/${raw}`, images: ['/metadata/opengraph-image.jpg'] },
    twitter: { card: 'summary_large_image' as const, title, description, images: ['/metadata/twitter-image.jpg'] },
  }
}

export default async function StockAlertsPage({ params, searchParams }: Props) {
  const symbol = decodeURIComponent((await params).symbol)
  const filters = { ...parseFilters(await searchParams), stock: undefined }

  return (
    <ContentLayout title="Stock Alerts">
      <header className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center gap-4">
        <FallbackImage src={`/assets/stockimages/${symbol}.png`} alt="" width={56} height={56} className="rounded-full border" />
        <div className="flex-1">
          <Link href="/alerts" className="text-sm text-muted-foreground hover:underline">All alerts</Link>
          <h1 className="text-3xl font-bold tracking-tight">{symbol}</h1>
        </div>
        <Link href={`/stocks/${encodeURIComponent(symbol)}`} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">View stock details</Link>
      </header>
      <AlertsView base={`/alerts/${encodeURIComponent(symbol)}`} filters={filters} symbol={symbol} />
    </ContentLayout>
  )
}