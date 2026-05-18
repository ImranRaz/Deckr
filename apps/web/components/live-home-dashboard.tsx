"use client";

import Link from "next/link";
import { ArrowRight, Boxes, FolderKanban, Library, UploadCloud } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { MetricStrip } from "@/components/metric-strip";
import { Badge } from "@/components/ui/badge";
import { fetchAssets, fetchCollections, fetchPursuits, fetchUploadHistory } from "@/lib/api";
import type { ApiCollection, Pursuit, SlideAsset, UploadHistory } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function LiveHomeDashboard() {
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [uploads, setUploads] = useState<UploadHistory[]>([]);
  const [collections, setCollections] = useState<ApiCollection[]>([]);
  const [pursuits, setPursuits] = useState<Pursuit[]>([]);
  const [message, setMessage] = useState("Loading live workspace");

  useEffect(() => {
    async function load() {
      try {
        const [assetResponse, uploadResponse, collectionResponse, pursuitResponse] = await Promise.all([
          fetchAssets({ limit: 100 }),
          fetchUploadHistory(),
          fetchCollections(),
          fetchPursuits()
        ]);
        setAssets(assetResponse.items);
        setUploads(uploadResponse);
        setCollections(collectionResponse);
        setPursuits(pursuitResponse);
        setMessage("Live workspace data");
      } catch {
        setAssets([]);
        setUploads([]);
        setCollections([]);
        setPursuits([]);
        setMessage("API unavailable. Start the backend to see live workspace data.");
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
      <div className="flex justify-end text-sm text-muted-foreground">{message}</div>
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
            {uploads.map((upload) => (
              <div key={upload.sourceFileId} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="text-sm font-medium">{upload.clientName ? `${upload.clientName} deck` : upload.originalName}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {upload.slideCount} slides / {formatDate(upload.createdAt)}
                  </div>
                </div>
                <Badge tone="green">{upload.processingStatus}</Badge>
              </div>
            ))}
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
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={`/collections/${collection.id}`}
              className="flex items-center justify-between gap-3 py-3 transition hover:text-muted-foreground"
            >
              <div>
                <div className="text-sm font-medium">{collection.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {collection.items.length} slides / Updated {formatDate(collection.updatedAt)}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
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
