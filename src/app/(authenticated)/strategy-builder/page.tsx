import Link from "next/link";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import StrategyBuilder from "./strategy-builder-section";
import { getInitialData } from "./initial-data";

export const dynamic = "force-dynamic";

export default async function ScreenersPage({
  searchParams,
}: {
  searchParams: Promise<{ index?: string; date?: string; time?: string }>;
}) {
  const initial = await getInitialData(await searchParams);

  return (
    <ContentLayout title="Strategy Builder">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Strategy Builder</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="mt-4">
        <StrategyBuilder initial={initial} />
      </div>
    </ContentLayout>
  );
}