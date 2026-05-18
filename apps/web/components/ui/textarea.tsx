import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-28 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground shadow-control outline-none transition-colors placeholder:text-tertiary focus:border-accent focus:ring-2 focus:ring-foreground/10",
        className
      )}
      {...props}
    />
  );
}
