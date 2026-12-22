// Server Component: fetches on the server, so the HTML already contains the data
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { ContentLayout } from "@/components/admin-panel/content-layout";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import OptionChain from "./option-chain-master";
import { getChain } from "./chain-data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Option Chain",
  description: "NSE option chain with open interest, PCR and Greeks",
};

type Props = { searchParams: Promise<{ symbol?: string; expiry?: string }> };

export default async function Page({ searchParams }: Props) {
  const { symbol, expiry } = await searchParams;
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  const chain = await getChain(db, symbol?.toUpperCase() || "NIFTY", expiry);

  return (
    <ContentLayout title="Option Chain">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>Option Chain</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <OptionChain chain={chain} />
    </ContentLayout>
  );
}