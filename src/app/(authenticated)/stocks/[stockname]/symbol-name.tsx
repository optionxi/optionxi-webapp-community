"use client";
import { useParams } from "next/navigation";

export function SymbolName() {
  const params = useParams<{ stockname: string }>();
  return <>{decodeURIComponent(params?.stockname ?? "").toUpperCase()}</>;
}