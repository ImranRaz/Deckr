"use client";

import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode
} from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { cn } from "@/lib/utils";

const SIDEBAR_STORAGE_KEY = "deckr.sidebar.open";

type SidebarState = "expanded" | "collapsed";

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean | ((open: boolean) => boolean)) => void;
  state: SidebarState;
  toggleSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = useContext(SidebarContext);

  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

type SidebarProviderProps = HTMLAttributes<HTMLDivElement> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function SidebarProvider({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className,
  style,
  children,
  ...props
}: SidebarProviderProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [hydrated, setHydrated] = useState(false);
  const open = hydrated ? (controlledOpen ?? uncontrolledOpen) : defaultOpen;
  const state: SidebarState = open ? "expanded" : "collapsed";

  const setOpen = useCallback(
    (value: boolean | ((open: boolean) => boolean)) => {
      const nextOpen = typeof value === "function" ? value(open) : value;

      if (controlledOpen === undefined) {
        setUncontrolledOpen(nextOpen);
      }

      onOpenChange?.(nextOpen);
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextOpen));
    },
    [controlledOpen, onOpenChange, open]
  );

  const toggleSidebar = useCallback(() => {
    setOpen((current) => !current);
  }, [setOpen]);

  useEffect(() => {
    if (controlledOpen === undefined) {
      const storedOpen = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (storedOpen !== null) {
        setUncontrolledOpen(storedOpen === "true");
      }
    }
    setHydrated(true);
  }, [controlledOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "b" || (!event.metaKey && !event.ctrlKey)) return;
      event.preventDefault();
      toggleSidebar();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const contextValue = useMemo(
    () => ({ open, setOpen, state, toggleSidebar }),
    [open, setOpen, state, toggleSidebar]
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-sidebar-state={state}
        style={
          {
            "--sidebar-width": "16rem",
            "--sidebar-width-icon": "4.5rem",
            "--shell-header-height": "3rem",
            ...style
          } as CSSProperties
        }
        className={cn("group/sidebar-wrapper flex min-h-dvh w-full bg-background text-foreground", className)}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

type SidebarProps = HTMLAttributes<HTMLElement> & {
  collapsible?: "icon" | "none";
};

export function Sidebar({ className, style, collapsible = "icon", children, ...props }: SidebarProps) {
  const { state } = useSidebar();
  const width = collapsible === "icon" && state === "collapsed" ? "var(--sidebar-width-icon)" : "var(--sidebar-width)";

  return (
    <aside
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      style={{ width, ...style }}
      className={cn(
        "relative z-40 hidden h-dvh shrink-0 border-r border-border bg-surface transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:flex lg:flex-col",
        className
      )}
      {...props}
    >
      {children}
    </aside>
  );
}

export function SidebarInset({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex min-w-0 flex-1 flex-col", className)} {...props} />;
}

export function SidebarHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { state } = useSidebar();

  return (
    <div
      className={cn(
        "relative flex h-[var(--shell-header-height)] shrink-0 items-center border-b border-border",
        state === "collapsed" ? "justify-center px-2.5" : "px-3",
        className
      )}
      {...props}
    />
  );
}

export function SidebarContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { state } = useSidebar();

  return (
    <div
      className={cn(
        "deckr-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto py-3",
        state === "collapsed" ? "px-2.5" : "px-2",
        className
      )}
      {...props}
    />
  );
}

export function SidebarFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { state } = useSidebar();

  return (
    <div
      className={cn("shrink-0 border-t border-border py-2", state === "collapsed" ? "px-2.5" : "px-2", className)}
      {...props}
    />
  );
}

export function SidebarGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("py-1", className)} {...props} />;
}

export function SidebarGroupLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { state } = useSidebar();

  if (state === "collapsed") return null;

  return (
    <div
      className={cn("flex h-7 items-center px-3 text-[0.68rem] font-medium uppercase text-muted-foreground", className)}
      {...props}
    />
  );
}

export function SidebarGroupContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-1", className)} {...props} />;
}

export function SidebarMenu({ className, ...props }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn("flex list-none flex-col gap-1 p-0", className)} {...props} />;
}

export function SidebarMenuItem({ className, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn("m-0 p-0", className)} {...props} />;
}

type SidebarMenuButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  isActive?: boolean;
};

export function SidebarMenuButton({
  asChild,
  isActive,
  className,
  children,
  title,
  ...props
}: SidebarMenuButtonProps) {
  const { state } = useSidebar();
  const child = asChild ? Children.only(children) : null;
  const classes = cn(
    "group/menu-button flex items-center gap-3 rounded-md text-sm font-medium transition-[background,color,box-shadow] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50",
    state === "collapsed" ? "mx-auto h-9 w-9 justify-center px-0" : "h-10 w-full justify-start px-3",
    isActive
      ? "bg-muted text-foreground ring-1 ring-border"
      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
    className
  );

  if (asChild && isValidElement(child)) {
    const element = child as ReactElement<Record<string, unknown>>;
    const childClassName = typeof element.props.className === "string" ? element.props.className : undefined;
    const childTitle = typeof element.props.title === "string" ? element.props.title : undefined;

    return cloneElement(element, {
      ...props,
      "aria-current": isActive ? "page" : undefined,
      "data-active": isActive ? "true" : "false",
      className: cn(classes, childClassName),
      title: title ?? childTitle
    });
  }

  return (
    <button
      type="button"
      aria-current={isActive ? "page" : undefined}
      data-active={isActive ? "true" : "false"}
      className={classes}
      title={title}
      {...props}
    >
      {children}
    </button>
  );
}

type SidebarTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** `bar` sits in the top bar; `edge` floats on the sidebar seam (legacy). */
  placement?: "bar" | "edge";
};

export function SidebarTrigger({ className, placement = "bar", ...props }: SidebarTriggerProps) {
  const { open, toggleSidebar } = useSidebar();
  const Icon = open ? PanelLeftClose : PanelLeftOpen;

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      className={cn(
        "flex shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        placement === "edge"
          ? "absolute -right-3 top-1/2 z-50 h-7 w-7 -translate-y-1/2 rounded-full border border-border bg-surface shadow-panel"
          : "h-8 w-8 rounded-md border border-border bg-surface",
        className
      )}
      aria-label={open ? "Collapse navigation" : "Expand navigation"}
      title={open ? "Collapse navigation" : "Expand navigation"}
      {...props}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

export function SidebarRail({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { open, toggleSidebar } = useSidebar();

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      className={cn("absolute inset-y-0 -right-2 hidden w-4 cursor-ew-resize lg:block", className)}
      aria-label={open ? "Collapse navigation" : "Expand navigation"}
      tabIndex={-1}
      {...props}
    />
  );
}
