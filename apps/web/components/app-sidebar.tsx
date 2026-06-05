"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  Boxes,
  FolderKanban,
  Home,
  Palette,
  Settings,
  ShieldCheck,
  UploadCloud
} from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const catalogNavigation = [
  { label: "Slide gallery", href: "/catalog", icon: Boxes },
  { label: "Collections", href: "/collections", icon: Archive },
  { label: "Uploads", href: "/uploads", icon: UploadCloud },
  { label: "Templates", href: "/templates", icon: Palette },
  { label: "Governance", href: "/governance", icon: ShieldCheck }
];

const pursuitNavigation = [
  { label: "Workspaces", href: "/pursuits", icon: FolderKanban }
];

const mobileNavigation = [
  { label: "Home", href: "/", icon: Home },
  ...catalogNavigation,
  ...pursuitNavigation,
  { label: "Admin", href: "/admin", icon: Settings }
];

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const expanded = state === "expanded";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/"
          className={cn(
            "flex min-w-0 items-center overflow-hidden rounded-md transition-colors hover:bg-muted/60",
            expanded ? null : "mx-auto"
          )}
          aria-label="DECKR home"
        >
          <BrandLogo expanded={expanded} />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <NavItem label="Home" href="/" icon={Home} pathname={pathname} />
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Catalog</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {catalogNavigation.map((item) => (
                <NavItem key={item.href} {...item} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Pursuit</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {pursuitNavigation.map((item) => (
                <NavItem key={item.href} {...item} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <NavItem label="Admin" href="/admin" icon={Settings} pathname={pathname} />
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function NavItem({
  label,
  href,
  icon: Icon,
  pathname
}: {
  label: string;
  href: string;
  icon: typeof Home;
  pathname: string;
}) {
  const { state } = useSidebar();
  const active = isActivePath(pathname, href);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} title={label}>
        <Link href={href}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className={cn("min-w-0 truncate", state === "collapsed" ? "sr-only" : null)}>
            {label}
          </span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="deckr-scrollbar flex gap-2 overflow-x-auto border-b border-border bg-background px-4 py-2 lg:hidden">
      {mobileNavigation.map((item) => {
        const Icon = item.icon;
        const active = isActivePath(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
              active
                ? "bg-muted text-foreground ring-1 ring-border"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
