"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export const toggleGroupStyles = {
  root: "inline-flex h-10 shrink-0 items-center rounded-full border border-border bg-surface p-1 shadow-control",
  item: {
    default:
      "inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50",
    icon: "inline-flex h-8 w-8 items-center justify-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
  },
  pressed: "bg-accent text-white hover:bg-accent hover:text-white",
  idle: "text-muted-foreground hover:bg-muted hover:text-foreground"
};

export function ToggleGroup({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="group" className={cn(toggleGroupStyles.root, className)} {...props}>
      {children}
    </div>
  );
}

export function ToggleGroupItem({
  pressed,
  size = "default",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  pressed: boolean;
  size?: "default" | "icon";
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        toggleGroupStyles.item[size],
        pressed ? toggleGroupStyles.pressed : toggleGroupStyles.idle,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ToggleGroupLabel({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
