"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, FileSpreadsheet, FileText } from "lucide-react";

import { KnowledgeAssetCard } from "@/components/knowledge-asset-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiUrl, fetchKnowledgeAssets } from "@/lib/api";
import type { KnowledgeAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

function statusTone(status: string): "green" | "neutral" | "amber" | "red" {
  if (status === "Approved") return "green";
  if (status === "Restricted") return "amber";
  if (status === "Retired") return "red";
  return "neutral";
}

export default function DocumentFileDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [assets, setAssets] = useState<KnowledgeAsset[]>([]);
  const [loading, setLoading] = useState(true);

  const fileId = params.fileId as string;

  useEffect(() => {
    if (!fileId) return;
    setLoading(true);
    fetchKnowledgeAssets({ limit: 250 })
      .then((response) => {
        const fileAssets = response.items.filter((a) => a.sourceFileId === fileId);
        setAssets(fileAssets);
      })
      .catch(() => setAssets([]))
      .finally(() => setLoading(false));
  }, [fileId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
      </div>
    );
  }

  if (!assets.length) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-sm font-semibold">Document not found</h2>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>
          Go back
        </Button>
      </div>
    );
  }

  const first = assets[0];
  const filename = first.originalFilename ?? first.title;
  const isSpreadsheet = first.assetKind === "reference_data" || first.assetKind === "spreadsheet";
  const Icon = isSpreadsheet ? FileSpreadsheet : FileText;
  const iconColor = isSpreadsheet ? "text-green-600" : "text-red-500";
  const totalRows = assets.reduce((sum, a) => sum + (a.rowCount ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Icon className={cn("h-6 w-6", iconColor)} />
          <div>
            <h1 className="text-lg font-semibold">{filename}</h1>
            <p className="text-sm text-muted-foreground">
              {assets.length} {assets.length === 1 ? "sheet" : "sheets"} · {totalRows} rows
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(first.approvalStatus)}>{first.approvalStatus}</Badge>
          {first.domain && <Badge tone="blue">{first.domain}</Badge>}
          {first.platform && <Badge tone="neutral">{first.platform}</Badge>}
          <a
            href={apiUrl(`/api/knowledge-assets/file/${fileId}/download`)}
            download={filename}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium transition hover:bg-muted"
          >
            <Download className="h-4 w-4" />
            Download
          </a>
        </div>
      </div>

      {/* Sheet grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((asset) => (
          <KnowledgeAssetCard
            key={asset.id}
            asset={asset}
            onClick={() => router.push(`/catalog/doc/${asset.id}`)}
          />
        ))}
      </div>
    </div>
  );
}
