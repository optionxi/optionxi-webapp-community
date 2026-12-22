"use client";

import { useEffect, useId, useRef, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PanelRightOpen, RefreshCw, X } from "lucide-react";

export function Modal({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium">
        <PanelRightOpen className="h-4 w-4" aria-hidden /> Details
      </button>
      <dialog
        ref={ref}
        aria-labelledby={id}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto w-[95%] max-w-2xl rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-black/60 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="max-h-[85vh] overflow-y-auto p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 id={id} className="text-lg font-semibold">{title}</h2>
            <button type="button" aria-label="Close" onClick={() => ref.current?.close()}>
              <X className="h-5 w-5" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

export function DatePicker({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const change = (date: string) => {
    const q = new URLSearchParams(params?.toString());
    if (date) q.set("date", date);
    else q.delete("date");
    q.delete("page");
    router.push(`${pathname}?${q}`);
  };

  return (
    <input
      type="date"
      aria-label="Signal date"
      value={value}
      onChange={(e) => change(e.target.value)}
      className="h-9 w-40 rounded-lg border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:[color-scheme:dark]"
    />
  );
}

export function LiveRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) start(() => router.refresh());
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return (
    <button type="button" onClick={() => start(() => router.refresh())} className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium">
      <RefreshCw className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} aria-hidden /> Refresh
    </button>
  );
}