'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Screener } from "@/datamodels/screeners_model";
import ScreenerResultsPage from "./scan-result";
import { CalendarIcon, CalendarDaysIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DataStockModel } from "@/datamodels/stock_model";

interface Props {
  category: "bullish" | "bearish";
  screener: Screener;
  bullish: Screener[];
  bearish: Screener[];
  stocks: DataStockModel[];
  total: number;
  pageSize: number;
  page: number;
  sort: "asc" | "desc";
  search: string;
}

const toSlug = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

export default function ScannerDetail({
  category, screener, bullish, bearish, stocks, total, pageSize, page, sort, search,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const screeners = category === "bearish" ? bearish : bullish;

  const go = (url: string) => startTransition(() => router.push(url));

  const handleCategoryChange = (value: string) => {
    const first = (value === "bearish" ? bearish : bullish)[0];
    if (first) go(`/screeners/${toSlug(first.name)}?category=${value}`);
  };

  const handleScreenerChange = (value: string) =>
    go(`/screeners/${toSlug(value)}?category=${category}`);

  const handleNavigate = useCallback(
    (changes: { q?: string; page?: number; sort?: "asc" | "desc" }) => {
      const next = { q: search, page, sort, ...changes };
      const qs = new URLSearchParams({ category, page: String(next.page), sort: next.sort });
      if (next.q) qs.set("q", next.q);
      startTransition(() => router.replace(`?${qs}`, { scroll: false }));
    },
    [category, search, page, sort, router]
  );

  // Render timeframe icon
  const renderTimeframeIcon = (timeframe: string) => {
    if (timeframe === 'daily') {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <CalendarIcon className="h-4 w-4 ml-2" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Daily timeframe</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (timeframe === 'weekly') {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <CalendarDaysIcon className="h-4 w-4 ml-2" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Weekly timeframe</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    return null;
  };

  return (
    <ContentLayout title={`Screener: ${screener.name}`}>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/screeners">Screeners</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <Select 
              onValueChange={handleCategoryChange} 
              value={category}
              disabled={pending}
            >
              <SelectTrigger className="w-[100px]">
                <SelectValue>{category === "bearish" ? "Bearish" : "Bullish"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bullish">Bullish</SelectItem>
                <SelectItem value="bearish">Bearish</SelectItem>
              </SelectContent>
            </Select>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <Select 
              onValueChange={handleScreenerChange} 
              value={screener.name}
              disabled={pending}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{screener.name}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {screeners.map(item => (
                  <SelectItem key={item.id} value={item.name}>
                    <div className="flex items-center">
                      <span>{item.name}</span>
                      {renderTimeframeIcon(item.timeframe)}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <br />
      <ScreenerResultsPage
        key={screener.id}
        screenerName={screener.name}
        stocks={stocks}
        total={total}
        pageSize={pageSize}
        currentPage={page}
        sortOrder={sort}
        query={search}
        loading={pending}
        onNavigate={handleNavigate}
      />
    </ContentLayout>
  );
}
