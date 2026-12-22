"use client";

import { Sidebar } from "@/components/admin-panel/sidebar";
import { useSidebar } from "@/hooks/use-sidebar";
import { useStore } from "@/hooks/use-store";
import { cn } from "@/lib/utils";
import { BottomNavbar } from "./botton-navbar";
import Footer from "../custom/cust_footer";

export default function AdminPanelLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const sidebar = useStore(useSidebar, (x) => x);

  // Store isn't available on the server: use defaults, never hide the page.
  const isOpen = sidebar?.getOpenState() ?? true;
  const disabled = sidebar?.settings.disabled ?? false;
  const offset = !disabled && (isOpen ? "lg:ml-72" : "lg:ml-[90px]");

  return (
    <>
      <Sidebar />
      <main
        className={cn(
          "min-h-[calc(100vh_-_56px)] bg-background dark:bg-background transition-[margin-left] ease-in-out duration-300 relative",
          offset
        )}
      >
        {children}
      </main>
      <footer
        className={cn(
          "transition-[margin-left] ease-in-out duration-300 bg-background",
          offset
        )}
      >
        <Footer />
      </footer>
      <BottomNavbar />
    </>
  );
}