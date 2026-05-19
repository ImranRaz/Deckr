"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Download, Loader2, Pencil, Plus, ShieldCheck } from "lucide-react";

import { buildAdminSlideUrl } from "@/lib/admin-url";

import { useSlideBasket } from "@/components/catalog-basket";
import { assetClientLabel, assetDisplayLabel, SlidePreview } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { fetchAsset } from "@/lib/api";
import type { SlideAsset } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function LiveAssetDetail({ assetId }: { assetId: string }) {
  const basket = useSlideBasket();
  const [asset, setAsset] = useState<SlideAsset | undefined>();
  const [message, setMessage] = useState("Loading asset");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await fetchAsset(assetId);
        setAsset(response);
        setMessage("Live API asset");
      } catch {
        setAsset(undefined);
        setMessage("Asset not found in the live catalog.");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [assetId]);

  if (!asset) {
    return (
      <div className="border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        {loading ? "Loading slide asset..." : message}
      </div>
    );
  }

  const displayLabel = assetDisplayLabel(asset);
  const selected = basket.isSelected(asset.id);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <section className="min-w-0">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">{displayLabel}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {assetClientLabel(asset)} / Source slide {asset.slideNumber}
            </p>
          </div>
          <Badge tone={message.includes("Live") ? "green" : "amber"}>{message}</Badge>
        </div>
        <SlidePreview asset={asset} />
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="border-y border-border py-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">Client</div>
            <div className="mt-2 text-sm font-medium">{asset.sourceDeckClientName ?? "Not set"}</div>
            <div className="mt-1 text-xs text-muted-foreground">Source slide {asset.slideNumber}</div>
          </div>
          <div className="border-y border-border py-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">Governance</div>
            <div className="mt-2 flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-success" />
              {asset.approvalStatus}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">Editability {asset.editabilityScore}</div>
          </div>
          <div className="border-y border-border py-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">Reuse</div>
            <div className="mt-2 text-sm font-medium">{asset.reuseCount} proposal shells</div>
            <div className="mt-1 text-xs text-muted-foreground">Updated {formatDate(asset.updatedAt)}</div>
          </div>
        </div>
      </section>
      <aside className="space-y-5 border-l border-border pl-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Metadata</h2>
            <Link
              href={buildAdminSlideUrl(asset.sourceDeckId, asset.id)}
              className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <Pencil className="h-3 w-3" aria-hidden />
              Edit
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {asset.taxonomyCategory ? <Badge>{asset.taxonomyCategory}</Badge> : null}
            {asset.proposalArchetype ? <Badge>{asset.proposalArchetype}</Badge> : null}
            {asset.domain ? <Badge>{asset.domain}</Badge> : null}
            {asset.platform ? <Badge>{asset.platform}</Badge> : null}
            {(asset.tags ?? []).map((tag) => (
              <Badge key={tag} tone="blue">{tag}</Badge>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Composition actions</h2>
          <div className="mt-4 grid gap-2">
            <button
              className={buttonStyles({
                variant: selected ? "primary" : "secondary",
                className: "w-full"
              })}
              onClick={() => basket.toggle(asset)}
            >
              {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {selected ? "Added to basket" : "Add to basket"}
            </button>
            <button className={buttonStyles({ variant: "outline", className: "w-full" })}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export single slide
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
