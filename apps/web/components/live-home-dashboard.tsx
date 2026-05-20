"use client";

import Link from "next/link";
import { ArrowRight, Boxes, FolderKanban, Library, UploadCloud } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  catalogPreviewPaths,
  collectionPreviewPaths,
  CompactStackedThumbnails
} from "@/components/deck-catalog-card";
import { MetricStrip } from "@/components/metric-strip";
import { Badge } from "@/components/ui/badge";
import { fetchAssets, fetchCatalogs, fetchCollections, fetchPursuits, fetchUploadHistory } from "@/lib/api";
import type { ApiCollection, CatalogSummary, Pursuit, SlideAsset, UploadHistory } from "@/lib/types";
import { formatDate } from "@/lib/utils";

function catalogForUpload(upload: UploadHistory, catalogs: CatalogSummary[]): CatalogSummary | undefined {
  return (
    catalogs.find((catalog) => catalog.sourceFileId === upload.sourceFileId) ??
    (upload.sourceDeckId ? catalogs.find((catalog) => catalog.id === upload.sourceDeckId) : undefined)
  );
}

export function LiveHomeDashboard() {
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [uploads, setUploads] = useState<UploadHistory[]>([]);
  const [catalogs, setCatalogs] = useState<CatalogSummary[]>([]);
  const [collections, setCollections] = useState<ApiCollection[]>([]);
  const [pursuits, setPursuits] = useState<Pursuit[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [assetResponse, uploadResponse, catalogResponse, collectionResponse, pursuitResponse] =
          await Promise.all([
            fetchAssets({ limit: 100 }),
            fetchUploadHistory(),
            fetchCatalogs({ limit: 50 }),
            fetchCollections(),
            fetchPursuits()
          ]);
        setAssets(assetResponse.items);
        setUploads(uploadResponse);
        setCatalogs(catalogResponse.items);
        setCollections(collectionResponse);
        setPursuits(pursuitResponse);
      } catch {
        setAssets([]);
        setUploads([]);
        setCatalogs([]);
        setCollections([]);
        setPursuits([]);
      }
    }

    void load();
  }, []);

  const approvedCount = useMemo(
    () => assets.filter((asset) => asset.approvalStatus === "Approved").length,
    [assets]
  );

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          { label: "Slide assets", value: String(assets.length), detail: `${approvedCount} approved` },
          { label: "Uploads", value: String(uploads.length), detail: "Source files cataloged" },
          { label: "Collections", value: String(collections.length), detail: "Ready for export" },
          { label: "Pursuits", value: String(pursuits.length), detail: "RFP workspaces" }
        ]}
      />

      <section className="grid gap-8 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-sm font-semibold">Recent uploads</h2>
              <p className="mt-1 text-xs text-muted-foreground">Decks that generated catalog slide assets</p>
            </div>
            <Link href="/uploads" className="text-sm font-medium text-foreground underline-offset-4 hover:underline">
              Upload
            </Link>
          </div>
          <div className="divide-y divide-border">
            {uploads.map((upload) => {
              const catalog = catalogForUpload(upload, catalogs);
              const previewPaths = catalog ? catalogPreviewPaths(catalog) : [];
              const href = upload.sourceDeckId ? `/catalogs/${upload.sourceDeckId}` : "/uploads";
              const label = upload.clientName ? `${upload.clientName} deck` : upload.originalName;

              return (
                <Link
                  key={upload.sourceFileId}
                  href={href}
                  className="flex items-center gap-3 py-3 transition hover:bg-muted/30"
                >
                  <CompactStackedThumbnails paths={previewPaths} slideCount={upload.slideCount} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {upload.slideCount} slides / {formatDate(upload.createdAt)}
                    </div>
                  </div>
                  <Badge tone="green">{upload.processingStatus}</Badge>
                </Link>
              );
            })}
            {!uploads.length ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No uploads yet. Start with a PPTX deck.
              </div>
            ) : null}
          </div>
        </div>

        <div className="border-l border-border pl-6">
          <h2 className="text-sm font-semibold">Quick actions</h2>
          <div className="mt-4 grid gap-2">
            {[
              { label: "Upload deck", href: "/uploads", icon: UploadCloud },
              { label: "Browse catalog", href: "/catalog", icon: Boxes },
              { label: "Open collections", href: "/collections", icon: Library },
              { label: "Review pursuits", href: "/pursuits", icon: FolderKanban }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex h-10 items-center justify-between border-b border-border text-sm font-medium transition hover:text-muted-foreground"
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-sm font-semibold">Collections</h2>
          <Link href="/collections" className="text-sm font-medium text-foreground underline-offset-4 hover:underline">
            View all
          </Link>
        </div>
        <div className="divide-y divide-border">
          {collections.map((collection) => {
            const previewPaths = collectionPreviewPaths(collection);

            return (
              <Link
                key={collection.id}
                href={`/collections/${collection.id}`}
                className="flex items-center gap-3 py-3 transition hover:bg-muted/30"
              >
                <CompactStackedThumbnails
                  paths={previewPaths}
                  slideCount={collection.items.length}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{collection.name}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {collection.items.length} slides / Updated {formatDate(collection.updatedAt)}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
          {!collections.length ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No collections yet. Add slides from the catalog basket.
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
