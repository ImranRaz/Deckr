import type { ReactNode } from "react";

import { AppSidebar, MobileNav } from "@/components/app-sidebar";
import { CatalogBasketProvider } from "@/components/catalog-basket";
import { TopBar } from "@/components/top-bar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <TopBar />
          <MobileNav />
          <CatalogBasketProvider>
            <main className="min-w-0 flex-1">{children}</main>
          </CatalogBasketProvider>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
