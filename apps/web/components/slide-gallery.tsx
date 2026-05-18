"use client";

import { useMemo, useState } from "react";
import { Download, Filter, Search, SlidersHorizontal } from "lucide-react";

import { assetClientLabel, assetDisplayLabel, SlideCard } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ApprovalStatus, SlideAsset } from "@/lib/types";

const statuses: Array<ApprovalStatus | "All"> = ["All", "Draft", "Approved", "Restricted", "Retired"];

export function SlideGallery({
  assets,
  categories,
  showBasket = true
}: {
  assets: SlideAsset[];
  categories: string[];
  showBasket?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState<ApprovalStatus | "All">("All");
  const [basketIds, setBasketIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return assets.filter((asset) => {
      const haystack = `${asset.title} ${asset.summary} ${asset.extractedText} ${asset.taxonomyCategory} ${asset.slideType} ${asset.solutionPlanLayer} ${asset.sectionContext} ${asset.classificationReason} ${asset.sourceDeckClientName} ${asset.tags.join(" ")}`.toLowerCase();
      const matchesQuery = query.trim() ? haystack.includes(query.trim().toLowerCase()) : true;
      const matchesCategory = category === "All" || asset.taxonomyCategory === category;
      const matchesStatus = status === "All" || asset.approvalStatus === status;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [assets, category, query, status]);

  function toggleBasket(asset: SlideAsset) {
    setBasketIds((current) =>
      current.includes(asset.id)
        ? current.filter((assetId) => assetId !== asset.id)
        : [...current, asset.id]
    );
  }

  const basketAssets = assets.filter((asset) => basketIds.includes(asset.id));

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
              placeholder="Search by title, text, domain, or platform"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 text-sm text-muted-foreground">
              <Filter className="h-4 w-4" />
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-9 bg-transparent text-sm text-foreground outline-none"
              >
                <option>All</option>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 text-sm text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4" />
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as ApprovalStatus | "All")}
                className="h-9 bg-transparent text-sm text-foreground outline-none"
              >
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{filtered.length} slide assets</span>
          <span>Sorted by recent updates</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((asset) => (
            <SlideCard
              key={asset.id}
              asset={asset}
              selected={basketIds.includes(asset.id)}
              onAdd={showBasket ? toggleBasket : undefined}
            />
          ))}
        </div>
      </div>
      {showBasket ? (
        <aside className="rounded-lg border border-border bg-surface p-4 xl:sticky xl:top-20 xl:h-[calc(100dvh-6rem)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Deck basket</h2>
              <p className="mt-1 text-xs text-muted-foreground">Selected reusable slides</p>
            </div>
            <Badge tone={basketAssets.length ? "blue" : "neutral"}>{basketAssets.length}</Badge>
          </div>
          <div className="mt-4 space-y-3">
            {basketAssets.length ? (
              basketAssets.map((asset, index) => (
                <div key={asset.id} className="rounded-md border border-border bg-background p-3">
                  <div className="text-xs font-medium text-muted-foreground">Slide {index + 1}</div>
                  <div className="mt-1 text-sm font-medium leading-5">{assetDisplayLabel(asset)}</div>
                  <div className="mt-2 text-xs text-muted-foreground">{assetClientLabel(asset)} / Source slide {asset.slideNumber}</div>
                </div>
              ))
            ) : (
              <div className="rounded-md border border-dashed border-border bg-background p-4 text-sm leading-6 text-muted-foreground">
                Add approved slides from the gallery to assemble a proposal shell.
              </div>
            )}
          </div>
          <Button className="mt-4 w-full" variant="primary" disabled={!basketAssets.length}>
            <Download className="h-4 w-4" />
            Export PPTX
          </Button>
        </aside>
      ) : null}
    </div>
  );
}
