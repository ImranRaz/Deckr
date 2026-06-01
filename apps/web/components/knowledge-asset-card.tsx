"use client";

import { FileSpreadsheet, FileText, File } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { KnowledgeAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

function assetIcon(kind: string) {
  if (kind === "reference_data" || kind === "spreadsheet") return FileSpreadsheet;
  return FileText;
}

function iconColor(kind: string) {
  if (kind === "reference_data" || kind === "spreadsheet") return "text-green-600";
  return "text-red-500";
}

function statusTone(status: string): "green" | "neutral" | "amber" | "red" {
  if (status === "Approved") return "green";
  if (status === "Restricted") return "amber";
  if (status === "Retired") return "red";
  return "neutral";
}

export function KnowledgeAssetCard({
  asset,
  sheetCount,
  totalRows,
  onClick,
  className,
}: {
  asset: KnowledgeAsset;
  sheetCount?: number;
  totalRows?: number;
  onClick?: () => void;
  className?: string;
}) {
  const Icon = assetIcon(asset.assetKind);
  const hasTablePreview = asset.sampleRows && asset.columnHeaders;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-xl border border-border bg-surface text-left transition hover:border-foreground/25 hover:shadow-sm",
        className
      )}
    >
      <div className="flex aspect-[16/9] items-center justify-center bg-white p-3">
        {hasTablePreview ? (
          <div className="w-full overflow-hidden rounded border border-border text-[9px] leading-tight">
            <table className="w-full table-fixed">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {asset.columnHeaders!.slice(0, 4).map((header, i) => (
                    <th key={i} className="px-1.5 py-1 text-left font-medium text-muted-foreground truncate max-w-[80px]">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {asset.sampleRows!.slice(0, 3).map((row, ri) => (
                  <tr key={ri} className="border-b border-border/50 last:border-0">
                    {row.slice(0, 4).map((cell, ci) => (
                      <td key={ci} className="px-1.5 py-0.5 truncate max-w-[80px] text-foreground/80">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Icon className={cn("h-10 w-10", iconColor(asset.assetKind))} />
            {asset.pageCount && (
              <span className="text-xs text-muted-foreground">{asset.pageCount} pages</span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 border-t border-border p-3">
        <div className="flex items-start gap-2">
          <Icon className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", iconColor(asset.assetKind))} />
          <span className="line-clamp-2 text-sm font-semibold leading-tight">
            {asset.originalFilename ?? asset.title}
          </span>
        </div>

        {sheetCount && sheetCount > 1 ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {sheetCount} sheets
          </p>
        ) : asset.summary ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">{asset.summary.slice(0, 80)}</p>
        ) : null}

        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          <Badge tone={statusTone(asset.approvalStatus)} size="sm">{asset.approvalStatus}</Badge>
          {asset.domain && <Badge tone="blue" size="sm">{asset.domain}</Badge>}
          {asset.platform && <Badge tone="neutral" size="sm">{asset.platform}</Badge>}
          {totalRows != null ? (
            <Badge tone="neutral" size="sm">{totalRows} rows</Badge>
          ) : asset.rowCount != null ? (
            <Badge tone="neutral" size="sm">{asset.rowCount} rows</Badge>
          ) : null}
        </div>
      </div>
    </button>
  );
}
