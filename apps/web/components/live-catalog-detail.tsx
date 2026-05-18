"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Loader2 } from "lucide-react";

import { catalogDisplayName, catalogSubtitle } from "@/components/deck-catalog-card";
import { SlideCard } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadCatalog, fetchCatalog } from "@/lib/api";
import type { CatalogDetail } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function LiveCatalogDetail({ deckId }: { deckId: string }) {
  const [detail, setDetail] = useState<CatalogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetchCatalog(deckId);
        setDetail(response);
      } catch {
        setDetail(null);
        setError("Catalog not found or API unavailable.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [deckId]);

  async function handleDownload() {
    if (!detail) return;
    setDownloading(true);
    try {
      await downloadCatalog(detail.catalog.id, detail.catalog.originalName);
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading catalog...
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        {error || "Catalog not found."}
      </div>
    );
  }

  const { catalog, slides } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Uploaded catalog</p>
          <h1 className="text-2xl font-semibold">{catalogDisplayName(catalog)}</h1>
          <p className="text-sm text-muted-foreground">{catalogSubtitle(catalog)}</p>
          <div className="flex flex-wrap gap-2">
            <Badge tone="blue">{catalog.slideCount} slides</Badge>
            {catalog.clientName ? <Badge>{catalog.clientName}</Badge> : null}
            {catalog.industry ? <Badge>{catalog.industry}</Badge> : null}
            {catalog.domain ? <Badge>{catalog.domain}</Badge> : null}
            <Badge>{catalog.approvalStatus}</Badge>
            <span className="text-xs text-muted-foreground">{formatDate(catalog.createdAt)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void handleDownload()} disabled={downloading}>
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Download original
          </Button>
          <Link
            href="/collections?tab=catalogs"
            className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            All catalogs
          </Link>
          <Link
            href="/admin"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            <ExternalLink className="h-4 w-4" />
            Admin review
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slides.map((asset) => (
          <Link key={asset.id} href={`/catalog/${asset.id}`}>
            <SlideCard asset={asset} />
          </Link>
        ))}
      </div>
    </div>
  );
}
