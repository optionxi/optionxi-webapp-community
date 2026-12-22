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
import { Screener } from "@/datamodels/screeners_model";
import { fetchScreeners } from "@/lib/supabaseDB/supabase_screeners";
import ScanerDashboard from "./scaner-section";

export const dynamic = "force-dynamic";

export default async function ScanersPage() {
  let bullish: Screener[] = [];
  let bearish: Screener[] = [];
  let error: string | null = null;

  try {
    [bullish, bearish] = await Promise.all([
      fetchScreeners("bullish"),
      fetchScreeners("bearish"),
    ]);
  } catch (err) {
    console.error("Error fetching screeners:", err);
    error = "Failed to load screeners";
  }

  return (
    <ContentLayout title="Screeners">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Screeners</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <br />
      <ScanerDashboard
        bullishScreeners={bullish}
        bearishScreeners={bearish}
        error={error}
        now={Date.now()}
      />
    </ContentLayout>
  );
}
