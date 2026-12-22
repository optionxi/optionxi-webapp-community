"use client";

import type { ComponentProps } from "react";
import { FallbackImage } from "@/components/custom/cust_fallback_image";
import { StockAreaChart } from "@/components/chart/chart-area-chart";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ScannerCard } from "../../screeners/custom-scanners-card";
import AISummaryFloatingButton from "@/components/custom/cust-ai-summary";

export function Logo({ symbol }: { symbol: string }) {
  return (
    <FallbackImage
      src={`/assets/stockimages/${symbol}.png`}
      alt={`${symbol} logo`}
      width={48}
      height={48}
      className="rounded-xl border bg-white"
    />
  );
}

export function PriceChart({ data }: { data: ComponentProps<typeof StockAreaChart>["data"] }) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  return (
    <StockAreaChart
      data={data}
      index="Date"
      height={isDesktop ? 384 : 260}
      valueFormatter={(n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
      series={[
        { key: "Price", label: "Price", color: "#2563eb", kind: "area" },
        { key: "SMA20", label: "20-day average", color: "#d97706", kind: "line", dashed: true },
        { key: "SMA50", label: "50-day average", color: "#7c3aed", kind: "line", dashed: true },
      ]}
    />
  );
}

export function Scanner(props: ComponentProps<typeof ScannerCard>) {
  return <ScannerCard {...props} />;
}

export function AskAI({ symbol }: { symbol: string }) {
  return <AISummaryFloatingButton symbol={symbol} />;
}