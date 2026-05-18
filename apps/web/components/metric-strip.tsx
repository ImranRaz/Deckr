import type { ReactNode } from "react";

export function MetricStrip({
  items
}: {
  items: Array<{ label: string; value: string; detail?: string; icon?: ReactNode }>;
}) {
  return (
    <div className="grid border-y border-border sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="border-b border-border px-1 py-4 last:border-b-0 sm:border-r sm:last:border-r-0 xl:border-b-0 xl:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">{item.label}</div>
            {item.icon ? <div className="text-muted-foreground">{item.icon}</div> : null}
          </div>
          <div className="mt-2 font-display text-3xl font-light text-foreground">{item.value}</div>
          {item.detail ? <div className="mt-1 text-sm text-muted-foreground">{item.detail}</div> : null}
        </div>
      ))}
    </div>
  );
}
