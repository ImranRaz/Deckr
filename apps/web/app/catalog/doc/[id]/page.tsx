"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, FileSpreadsheet, FileText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiUrl, fetchKnowledgeAsset } from "@/lib/api";
import type { KnowledgeAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

function statusTone(status: string): "green" | "neutral" | "amber" | "red" {
  if (status === "Approved") return "green";
  if (status === "Restricted") return "amber";
  if (status === "Retired") return "red";
  return "neutral";
}

export default function KnowledgeAssetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [asset, setAsset] = useState<KnowledgeAsset | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.id) return;
    setLoading(true);
    fetchKnowledgeAsset(params.id as string)
      .then(setAsset)
      .catch(() => setAsset(null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-sm font-semibold">Knowledge asset not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>
          Go back
        </Button>
      </div>
    );
  }

  const isSpreadsheet = asset.assetKind === "reference_data" || asset.assetKind === "spreadsheet";
  const Icon = isSpreadsheet ? FileSpreadsheet : FileText;
  const iconColor = isSpreadsheet ? "text-green-600" : "text-red-500";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2">
          <Icon className={cn("h-5 w-5", iconColor)} />
          <h1 className="text-lg font-semibold">{asset.title}</h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {isSpreadsheet && asset.columnHeaders && asset.fullRows ? (
            <div className="overflow-hidden rounded-lg border border-border bg-white shadow-card">
              <div className="overflow-x-auto -mx-px">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      {asset.columnHeaders.map((header, i) => (
                        <th
                          key={i}
                          className="whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase text-muted-foreground"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {asset.fullRows.map((row, ri) => (
                      <tr key={ri} className="transition hover:bg-muted/20">
                        {row.map((cell, ci) => (
                          <td key={ci} className="max-w-[250px] truncate px-3 py-2 text-foreground/90">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-white p-6 shadow-card">
              <pre className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {asset.extractedText || "No text content extracted."}
              </pre>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <h3 className="text-xs font-medium uppercase text-muted-foreground">Metadata</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Status</dt>
                <dd><Badge tone={statusTone(asset.approvalStatus)}>{asset.approvalStatus}</Badge></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Type</dt>
                <dd className="font-medium">{asset.assetKind}</dd>
              </div>
              {asset.domain && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Domain</dt>
                  <dd className="font-medium">{asset.domain}</dd>
                </div>
              )}
              {asset.platform && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Platform</dt>
                  <dd className="font-medium">{asset.platform}</dd>
                </div>
              )}
              {asset.taxonomyCategory && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="font-medium">{asset.taxonomyCategory}</dd>
                </div>
              )}
              {asset.sheetName && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Sheet</dt>
                  <dd className="font-medium">{asset.sheetName}</dd>
                </div>
              )}
              {asset.rowCount != null && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Rows</dt>
                  <dd className="font-medium">{asset.rowCount}</dd>
                </div>
              )}
              {asset.pageCount != null && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Pages</dt>
                  <dd className="font-medium">{asset.pageCount}</dd>
                </div>
              )}
            </dl>
          </div>

          {asset.tags.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-4">
              <h3 className="text-xs font-medium uppercase text-muted-foreground">Tags</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {asset.tags.map((tag) => (
                  <Badge key={tag} tone="neutral" size="sm">{tag}</Badge>
                ))}
              </div>
            </div>
          )}

          {asset.summary && (
            <div className="rounded-xl border border-border bg-surface p-4">
              <h3 className="text-xs font-medium uppercase text-muted-foreground">Summary</h3>
              <p className="mt-2 text-sm text-muted-foreground">{asset.summary}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
