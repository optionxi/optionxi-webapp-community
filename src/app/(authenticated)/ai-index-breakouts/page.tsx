// app/market-news/page.tsx
import Link from "next/link";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import AIPickedIndex from "./ai-index-breakouts";
import { getBreakouts, todayIST, type Group } from "./data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AI Picked Index Breakouts",
  description: "NIFTY and BANKNIFTY intraday breakouts picked by AI",
};

export default async function AIPickedIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: requested } = await searchParams;
  const today = todayIST();
  const valid = typeof requested === "string" && /^\d{4}-\d{2}-\d{2}$/.test(requested)
    && !Number.isNaN(Date.parse(requested)) && requested <= today;
  const date = valid ? requested : today;

  let groups: Group[] = [];
  let failed = false;
  try {
    groups = await getBreakouts(date);
  } catch (err) {
    console.error("Index breakouts:", err);
    failed = true;
  }

  return (
    <ContentLayout title="AI Summary Nifty">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>AI Picked Index</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <AIPickedIndex date={date} today={today} groups={groups} failed={failed} />
    </ContentLayout>
  );
}