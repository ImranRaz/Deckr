import Link from "next/link";
import { ArrowUpRight, Check, CircleDot, Plus, ShieldCheck } from "lucide-react";

import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ApprovalStatus, SlideAsset } from "@/lib/types";

function approvalBadgeClass(status: ApprovalStatus) {
  if (status === "Approved") return "border-success/15 bg-success/5 text-success";
  if (status === "Restricted") return "border-warning/20 bg-warning/5 text-warning";
  if (status === "Retired") return "border-danger/20 bg-danger/5 text-danger";
  return "border-border bg-muted text-muted-foreground";
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const Icon = status === "Approved" ? ShieldCheck : CircleDot;

  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs font-medium",
        approvalBadgeClass(status)
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}

export function SlideThumbnail({
  asset,
  className,
  frame = true
}: {
  asset: SlideAsset;
  className?: string;
  frame?: boolean;
}) {
  const label = asset.taxonomyCategory ?? "Cataloged slide";
  const imageUrl = mediaUrl(asset.thumbnailPath);

  return (
    <div
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-white",
        frame ? "border border-border" : null,
        className
      )}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={label} className="h-full w-full bg-white object-contain" />
      ) : (
        <div className="flex h-full flex-col p-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="h-2 w-20 rounded-sm bg-zinc-900" />
            <div className="h-2 w-10 rounded-sm bg-info" />
          </div>
          <div className="grid flex-1 grid-cols-[1.2fr_0.8fr] gap-3 pt-3">
            <div className="space-y-2">
              <div className="h-3 w-11/12 rounded-sm bg-zinc-800" />
              <div className="h-2 w-10/12 rounded-sm bg-tertiary/40" />
              <div className="h-2 w-8/12 rounded-sm bg-tertiary/40" />
              <div className="mt-4 h-6 w-20 rounded-sm bg-info/10" />
            </div>
            <div className="grid grid-rows-3 gap-2">
              <div className="rounded-sm border border-zinc-200 bg-zinc-50" />
              <div className="rounded-sm border border-zinc-200 bg-zinc-50" />
              <div className="rounded-sm border border-zinc-200 bg-zinc-50" />
            </div>
          </div>
        </div>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function SlidePreview({ asset }: { asset: SlideAsset }) {
  const label = asset.taxonomyCategory ?? "Cataloged slide";
  const imageUrl = mediaUrl(asset.thumbnailPath);

  return (
    <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-white">
      {imageUrl ? (
        <img src={imageUrl} alt={label} className="h-full w-full object-contain" />
      ) : (
        <SlideThumbnail asset={asset} />
      )}
    </div>
  );
}

export function assetDisplayLabel(asset: SlideAsset): string {
  return asset.title || asset.taxonomyCategory || "Cataloged slide";
}

export function assetSubtitleLabel(asset: SlideAsset): string {
  return (
    asset.solutionPlanLayer ||
    asset.proposalArchetype ||
    asset.slideType ||
    asset.summary ||
    "Metadata pending"
  );
}

export function assetClientLabel(asset: SlideAsset): string {
  return asset.sourceDeckClientName ? `Client: ${asset.sourceDeckClientName}` : "Client pending";
}

export function SlideCard({
  asset,
  selected,
  onAdd,
  dense = false,
  compact = false,
  hideStatus = false
}: {
  asset: SlideAsset;
  selected?: boolean;
  onAdd?: (asset: SlideAsset) => void;
  dense?: boolean;
  /** Hides subtitle and tightens metadata (used at smallest gallery size). */
  compact?: boolean;
  hideStatus?: boolean;
}) {
  const displayLabel = assetDisplayLabel(asset);
  const subtitle = assetSubtitleLabel(asset);

  return (
    <article className="group/slide min-w-0 transition duration-200 ease-out hover:-translate-y-0.5">
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border bg-white shadow-card transition duration-200 ease-out",
          "group-hover/slide:border-foreground/30 group-hover/slide:shadow-panel",
          selected ? "border-foreground/40 shadow-panel" : "border-border"
        )}
      >
        <Link
          href={`/catalog/${asset.id}`}
          className="block overflow-hidden"
          aria-label={`Open ${displayLabel}`}
        >
          <SlideThumbnail
            asset={asset}
            className="rounded-none border-0 transition duration-300 ease-out group-hover/slide:scale-[1.03]"
          />
        </Link>
        {onAdd ? (
          <button
            type="button"
            title={selected ? "Remove from basket" : "Add to basket"}
            className={cn(
              "absolute inline-flex items-center justify-center rounded-full border shadow-panel transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "group-hover/slide:scale-105",
              dense ? "right-1.5 top-1.5 h-7 w-7" : "right-2 top-2 h-8 w-8",
              selected
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-surface/95 text-foreground opacity-90 backdrop-blur group-hover/slide:opacity-100 hover:bg-muted"
            )}
            onClick={() => onAdd(asset)}
            aria-label={selected ? `Remove ${displayLabel} from basket` : `Add ${displayLabel} to basket`}
          >
            {selected ? (
              <Check className={dense ? "h-3.5 w-3.5" : "h-4 w-4"} />
            ) : (
              <Plus className={dense ? "h-3.5 w-3.5" : "h-4 w-4"} />
            )}
          </button>
        ) : null}
      </div>
      <div
        className={cn(
          "flex items-start justify-between gap-2 rounded-md px-0.5 transition duration-200",
          dense ? "mt-2" : "mt-3",
          "group-hover/slide:bg-muted/35"
        )}
      >
        <div className="min-w-0">
          <div className={cn("truncate text-muted-foreground", dense ? "text-[11px]" : "text-xs")}>
            {assetClientLabel(asset)}
          </div>
          <Link href={`/catalog/${asset.id}`} className="group/title mt-0.5 block">
            <h3
              className={cn(
                "line-clamp-1 font-semibold leading-5 text-foreground group-hover/slide:underline",
                dense ? "text-xs" : "text-sm"
              )}
            >
              {displayLabel}
            </h3>
          </Link>
          {!compact ? (
            <div className={cn("line-clamp-1 text-muted-foreground", dense ? "text-[11px]" : "text-xs")}>
              {subtitle}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!hideStatus && <ApprovalBadge status={asset.approvalStatus} />}
          {!dense ? (
            <Link
              href={`/catalog/${asset.id}`}
              className="hidden h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition hover:bg-muted hover:text-foreground sm:inline-flex"
              aria-label={`Open ${displayLabel}`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
