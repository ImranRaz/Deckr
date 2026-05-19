import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red";

const tones: Record<BadgeTone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  blue: "border-info/15 bg-info/5 text-info",
  green: "border-success/15 bg-success/5 text-success",
  amber: "border-warning/20 bg-warning/5 text-warning",
  red: "border-danger/20 bg-danger/5 text-danger"
};

const sizes = {
  default: "h-6 px-2.5 text-xs",
  sm: "h-5 px-1.5 text-[10px] leading-none"
} as const;

export function Badge({
  children,
  tone = "neutral",
  size = "default",
  className
}: {
  children: ReactNode;
  tone?: BadgeTone;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        sizes[size],
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
