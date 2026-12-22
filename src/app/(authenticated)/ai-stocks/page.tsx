// app/market-news/page.tsx
import Link from "next/link";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Suspense } from "react";
import StockAiSummary from "./stock-ai-summary";
import { Loading } from "./stock-client";
import { StockSearchEmptyState } from "./stock-empty-state";

export const metadata = {
  title: "AI Summary",
  description: "Real-time AI analysis of market trend using multiple indicators",
};

export default async function AISummaryStockPage({
  searchParams,
}: {
  searchParams: Promise<{ symbol?: string }>;
}) {
  const symbol = (await searchParams).symbol ?? "";

  return (
    <ContentLayout title="AI Summary Stocks">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage> <Link href="/ai-stocks">AI Summary</Link></BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <br/>
      {symbol ? (
        <Suspense key={symbol} fallback={<Loading symbol={symbol} />}>
          <StockAiSummary symbol={symbol} />
        </Suspense>
      ) : (
        <StockSearchEmptyState />
      )}
    </ContentLayout>
  );
}