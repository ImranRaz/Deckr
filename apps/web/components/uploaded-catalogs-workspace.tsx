"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Layers3, Loader2, Search } from "lucide-react";

import { catalogDisplayName, catalogSubtitle } from "@/components/deck-catalog-card";
import { ApprovalBadge, SlideCard, SlideThumbnail } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCatalog, fetchCatalog, fetchCatalogs } from "@/lib/api";
import type { CatalogDetail, CatalogSummary, SlideAsset } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export function UploadedCatalogsWorkspace({
  compactSidebar = false
}: {
  compactSidebar?: boolean;
}) {
  const [catalogs, setCatalogs] = useState<CatalogSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<CatalogDetail | null>(null);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [online, setOnline] = useState(false);
  const [message, setMessage] = useState("Loading uploaded catalogs");
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function refreshCatalogs() {
    setBusy(true);
    try {
      const response = await fetchCatalogs({ limit: 200 });
      setCatalogs(response.items);
      setOnline(true);
      setMessage(response.items.length ? "Live uploaded catalogs" : "No uploaded catalogs yet.");
      setSelectedId((current) =>
        response.items.some((catalog) => catalog.id === current)
          ? current
          : response.items[0]?.id ?? ""
      );
    } catch {
      setCatalogs([]);
      setOnline(false);
      setMessage("API unavailable. Start the backend to view uploaded catalogs.");
    } finally {
      setBusy(false);
    }
  }

  async function refreshDetail(deckId: string) {
    if (!deckId) {
      setDetail(null);
      return;
    }
    try {
      const response = await fetchCatalog(deckId);
      setDetail(response);
    } catch {
      setDetail(null);
    }
  }

  useEffect(() => {
    void refreshCatalogs();
  }, []);

  useEffect(() => {
    void refreshDetail(selectedId);
  }, [selectedId]);

  const filteredCatalogs = useMemo(() => {
    const normalizedQuery = catalogQuery.trim().toLowerCase();
    if (!normalizedQuery) return catalogs;

    return catalogs.filter((catalog) => {
      const haystack = [
        catalog.name,
        catalog.originalName,
        catalog.clientName,
        catalog.industry,
        catalog.domain,
        catalog.platform,
        catalog.deckContentType,
        catalog.proposalArchetype,
        catalogSubtitle(catalog)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [catalogs, catalogQuery]);

  const selectedCatalog = useMemo(
    () => catalogs.find((catalog) => catalog.id === selectedId) ?? catalogs[0],
    [catalogs, selectedId]
  );

  async function handleDownload() {
    if (!selectedCatalog) return;
    setDownloading(true);
    try {
      await downloadCatalog(selectedCatalog.id, selectedCatalog.originalName);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className={cn("grid gap-8", compactSidebar ? "xl:grid-cols-[360px_1fr]" : "xl:grid-cols-[400px_1fr]")}>
      <aside className="min-w-0 border-r border-border pr-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Uploaded catalogs</h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">{message}</p>
          </div>
          <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={catalogQuery}
            onChange={(event) => setCatalogQuery(event.target.value)}
            className="pl-9"
            placeholder="Find catalog"
          />
        </div>

        <div className="deckr-scrollbar mt-4 max-h-[760px] space-y-2 overflow-auto pr-1">
          {filteredCatalogs.map((catalog) => (
            <CatalogListItem
              key={catalog.id}
              catalog={catalog}
              selected={selectedCatalog?.id === catalog.id}
              onSelect={() => setSelectedId(catalog.id)}
            />
          ))}
        </div>
        {!filteredCatalogs.length ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface p-4 text-sm leading-6 text-muted-foreground">
            {busy
              ? "Loading catalogs..."
              : catalogs.length
                ? "No catalogs match this filter."
                : "No uploaded catalogs yet. Upload a PPTX deck from Uploads."}
          </div>
        ) : null}
      </aside>

      <section className="min-w-0">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">
              {selectedCatalog ? catalogDisplayName(selectedCatalog) : "No catalog selected"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedCatalog
                ? `${selectedCatalog.slideCount} slide${selectedCatalog.slideCount === 1 ? "" : "s"} · ${catalogSubtitle(selectedCatalog)}`
                : "Select an uploaded catalog"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void refreshCatalogs()} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Refresh
            </Button>
            {selectedCatalog ? (
              <>
                <Button variant="primary" onClick={() => void handleDownload()} disabled={downloading}>
                  {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  Download original
                </Button>
                <Link
                  href={`/catalogs/${selectedCatalog.id}`}
                  className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
                >
                  Open detail
                </Link>
              </>
            ) : null}
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {selectedCatalog ? <ApprovalBadge status={selectedCatalog.approvalStatus} /> : null}
          {selectedCatalog?.clientName ? <Badge>{selectedCatalog.clientName}</Badge> : null}
          {selectedCatalog?.industry ? <Badge>{selectedCatalog.industry}</Badge> : null}
          {selectedCatalog?.domain ? <Badge>{selectedCatalog.domain}</Badge> : null}
          {selectedCatalog?.platform ? <Badge>{selectedCatalog.platform}</Badge> : null}
          {selectedCatalog ? <span>{formatDate(selectedCatalog.createdAt)}</span> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {detail?.slides.map((asset) => (
            <Link key={asset.id} href={`/catalog/${asset.id}`}>
              <SlideCard asset={asset} />
            </Link>
          ))}
        </div>
        {!detail?.slides.length ? (
          <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            {selectedCatalog ? "No slides found for this catalog." : "Select an uploaded catalog to review its slides."}
          </div>
        ) : null}
      </section>
    </div>
  );
}

function CatalogListItem({
  catalog,
  selected,
  onSelect
}: {
  catalog: CatalogSummary;
  selected: boolean;
  onSelect: () => void;
}) {
  const previewAsset = previewAssetFromCatalog(catalog);
  const subtitle = catalogSubtitle(catalog);

  return (
    <div
      className={cn(
        "w-full rounded-xl border bg-surface p-3 text-left transition hover:border-foreground/25 hover:bg-muted/40",
        selected ? "border-foreground" : "border-border"
      )}
    >
      <div className="flex items-start gap-3">
        <button type="button" onClick={onSelect} className="shrink-0 text-left">
          {previewAsset ? (
            <SlideThumbnail asset={previewAsset} frame={false} className="h-[72px] w-32 rounded-lg" />
          ) : (
            <div className="flex h-[72px] w-32 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Layers3 className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onSelect} className="block w-full text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{catalogDisplayName(catalog)}</div>
                <div className="mt-1 truncate text-xs text-muted-foreground">{subtitle}</div>
              </div>
              <ApprovalBadge status={catalog.approvalStatus} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="blue">
                <Layers3 className="mr-1 h-3 w-3" />
                {catalog.slideCount} slides
              </Badge>
              {catalog.clientName ? <Badge>{catalog.clientName}</Badge> : null}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">{formatDate(catalog.createdAt)}</div>
          </button>
        </div>
      </div>
    </div>
  );
}

function previewAssetFromCatalog(catalog: CatalogSummary): SlideAsset | null {
  const thumbnailPath =
    catalog.previewThumbnailPath ?? catalog.previewSlideThumbnails[0] ?? null;
  if (!thumbnailPath) return null;
  return {
    id: catalog.id,
    sourceDeckId: catalog.id,
    slideNumber: 1,
    title: catalogDisplayName(catalog),
    summary: "",
    extractedText: "",
    thumbnailPath,
    needsReview: false,
    tags: [],
    editabilityScore: "Medium",
    approvalStatus: catalog.approvalStatus,
    reuseCount: 0,
    createdAt: catalog.createdAt,
    updatedAt: catalog.updatedAt
  };
}
