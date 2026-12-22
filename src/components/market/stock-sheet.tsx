'use client';

import { useState, type MouseEvent } from 'react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import StockDetailSideBarPage from '@/components/custom/cust_sidebar_stockdetails';

export default function StockSheet({ children }: { children: React.ReactNode }) {
  const [stock, setStock] = useState<string | null>(null);

  const open = (e: MouseEvent) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-stock]');
    if (row) setStock(row.dataset.stock!);
  };

  return (
    <>
      <div onClick={open}>{children}</div>
      <Sheet open={stock !== null} onOpenChange={(o) => !o && setStock(null)}>
        <SheetContent className="w-full overflow-auto">
          <SheetTitle className="sr-only">{stock}</SheetTitle>
          <div className="mt-4">{stock && <StockDetailSideBarPage stockname={stock} />}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}