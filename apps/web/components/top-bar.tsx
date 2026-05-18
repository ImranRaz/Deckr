import Link from "next/link";
import { Bell, Command, Plus, Search, UploadCloud } from "lucide-react";

import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative hidden w-full max-w-2xl sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9 pr-24" placeholder="Search slides, templates, pursuits" />
          <div className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground md:flex">
            <Command className="h-3 w-3" />
            K
          </div>
        </div>
        <div className="flex items-center gap-2 sm:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-foreground text-xs font-semibold text-background">
            D
          </div>
          <span className="text-sm font-semibold">DECKR</span>
        </div>
      </div>
      <Link href="/uploads" className={buttonStyles({ variant: "secondary", className: "hidden sm:inline-flex" })}>
        <UploadCloud className="h-4 w-4" />
        Upload
      </Link>
      <Link href="/collections" className={buttonStyles({ variant: "primary", className: "hidden sm:inline-flex" })}>
        <Plus className="h-4 w-4" />
        New collection
      </Link>
      <Button variant="ghost" size="icon" aria-label="Notifications">
        <Bell className="h-4 w-4" />
      </Button>
    </header>
  );
}
