"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export default function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button onClick={() => startTransition(() => router.refresh())} disabled={pending}
      className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 hover:bg-muted disabled:opacity-50">
      <RefreshCw size={14} className={pending ? "animate-spin" : ""} /> {pending ? "Refreshing" : "Refresh"}
    </button>
  );
}