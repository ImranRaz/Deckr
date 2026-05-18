"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, UploadCloud } from "lucide-react";

import { UploadPanel } from "@/components/upload-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadCatalog, fetchUploadHistory } from "@/lib/api";
import type { UploadHistory } from "@/lib/types";
import { formatDate } from "@/lib/utils";

function statusTone(status: string): "green" | "blue" | "amber" {
  const normalized = status.toLowerCase();
  if (normalized.includes("catalog")) return "green";
  if (normalized.includes("process")) return "blue";
  return "amber";
}

export function LiveUploadsWorkspace() {
  const [uploads, setUploads] = useState<UploadHistory[]>([]);
  const [online, setOnline] = useState(false);

  async function refresh() {
    try {
      const response = await fetchUploadHistory();
      setUploads(response);
      setOnline(true);
    } catch {
      setUploads([]);
      setOnline(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
      <UploadPanel onUploaded={refresh} />
      <aside className="border-l border-border pl-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Recent uploads</h2>
          </div>
          <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
        </div>
        <div className="mt-4 space-y-3">
          {uploads.map((upload) => (
            <UploadHistoryRow key={upload.sourceFileId} upload={upload} />
          ))}
        </div>
        {!uploads.length ? (
          <div className="mt-4 border border-dashed border-border bg-background p-4 text-sm leading-6 text-muted-foreground">
            No uploaded source files yet. Upload a PPTX deck to create catalog slide assets.
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function UploadHistoryRow({ upload }: { upload: UploadHistory }) {
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!upload.sourceDeckId) return;
    setDownloading(true);
    try {
      await downloadCatalog(upload.sourceDeckId, upload.originalName);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="border-b border-border py-3 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-sm font-medium">
          {upload.clientName ? `${upload.clientName} deck` : upload.originalName}
        </div>
        <Badge tone={statusTone(upload.processingStatus)}>{upload.processingStatus}</Badge>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {upload.slideCount ? `${upload.slideCount} slides` : "Source stored"} / {formatDate(upload.createdAt)}
        </p>
        {upload.sourceDeckId ? (
          <Button variant="outline" size="sm" onClick={() => void handleDownload()} disabled={downloading}>
            {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download
          </Button>
        ) : null}
      </div>
    </div>
  );
}
