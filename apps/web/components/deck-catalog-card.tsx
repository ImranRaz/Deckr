"use client";

import { Download, Layers3, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ApprovalBadge } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadCatalog, mediaUrl } from "@/lib/api";
import {
  type GalleryTileSize,
  deckCardContentSpacing,
  deckCardHideMetaBadges,
  deckCardHideSubtitle,
  deckCardIsCompact,
  deckCardPadding,
  deckThumbnailStackPadding
} from "@/lib/gallery-size";
import type { CatalogSummary } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export function catalogDisplayName(catalog: CatalogSummary): string {
  const deckName = catalog.name?.trim();
  if (deckName) return deckName;
  if (catalog.clientName?.trim()) return `${catalog.clientName.trim()} deck`;
  return catalog.originalName || "Uploaded catalog";
}

export function catalogSubtitle(catalog: CatalogSummary): string {
  return catalog.deckContentType || catalog.proposalArchetype || catalog.originalName;
}

export function DeckCatalogCard({
  catalog,
  selected = false,
  onSelect,
  showActions = true,
  gallerySize = "large",
  className
}: {
  catalog: CatalogSummary;
  selected?: boolean;
  onSelect?: () => void;
  showActions?: boolean;
  gallerySize?: GalleryTileSize;
  className?: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const compact = deckCardIsCompact(gallerySize);
  const thumbnails = catalog.previewSlideThumbnails.length
    ? catalog.previewSlideThumbnails
    : catalog.previewThumbnailPath
      ? [catalog.previewThumbnailPath]
      : [];

  async function handleDownload(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    setDownloading(true);
    try {
      await downloadCatalog(catalog.id, catalog.originalName);
    } finally {
      setDownloading(false);
    }
  }

  const content = (
    <>
      <DeckStackedThumbnails paths={thumbnails} slideCount={catalog.slideCount} gallerySize={gallerySize} />
      <div className={deckCardContentSpacing(gallerySize)}>
        <div
          className={cn(
            "flex gap-2",
            compact ? "flex-col items-start" : "items-start justify-between"
          )}
        >
          <div className="min-w-0 flex-1">
            <h3
              className={cn(
                "font-semibold leading-snug text-foreground",
                compact ? "line-clamp-2 text-xs" : "truncate text-sm"
              )}
            >
              {catalogDisplayName(catalog)}
            </h3>
            {!deckCardHideSubtitle(gallerySize) ? (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{catalogSubtitle(catalog)}</p>
            ) : null}
          </div>
          <ApprovalBadge status={catalog.approvalStatus} />
        </div>

        {!deckCardHideMetaBadges(gallerySize) ? (
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="blue">
              <Layers3 className="mr-1 h-3 w-3" />
              {catalog.slideCount} slides
            </Badge>
            {catalog.clientName ? <Badge>{catalog.clientName}</Badge> : null}
            {catalog.industry ? <Badge>{catalog.industry}</Badge> : null}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            {catalog.slideCount} slides · {formatDate(catalog.createdAt)}
          </p>
        )}

        {!deckCardHideMetaBadges(gallerySize) ? (
          <p className="text-xs text-muted-foreground">{formatDate(catalog.createdAt)}</p>
        ) : null}

        {showActions ? (
          <Button
            variant="outline"
            size={compact ? "sm" : "md"}
            className={cn("w-full", compact && "mt-0.5 h-8 text-xs")}
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {compact ? "Download" : "Download original"}
          </Button>
        ) : null}
      </div>
    </>
  );

  const cardClassName = cn(
    "block rounded-xl text-left transition hover:bg-muted/40",
    deckCardPadding(gallerySize),
    selected && "ring-1 ring-foreground/20",
    className
  );

  if (onSelect) {
    return (
      <button type="button" onClick={onSelect} className={cardClassName}>
        {content}
      </button>
    );
  }

  return (
    <Link href={`/catalogs/${catalog.id}`} className={cardClassName}>
      {content}
    </Link>
  );
}

export function DeckStackedThumbnails({
  paths,
  slideCount,
  gallerySize
}: {
  paths: string[];
  slideCount: number;
  gallerySize: GalleryTileSize;
}) {
  if (!paths.length) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Layers3 className="h-5 w-5" />
      </div>
    );
  }

  const stackCount = Math.min(paths.length, slideCount > 1 ? 3 : 1);
  const stackPaths = paths.slice(0, stackCount);
  const layerOffset =
    gallerySize === "small"
      ? { second: "translate-x-1 translate-y-1 scale-[0.98]", third: "translate-x-2 translate-y-2 scale-[0.96]" }
      : gallerySize === "medium"
        ? { second: "translate-x-1.5 translate-y-1.5 scale-[0.97]", third: "translate-x-3 translate-y-3 scale-[0.94]" }
        : { second: "translate-x-2 translate-y-2 scale-[0.96]", third: "translate-x-4 translate-y-4 scale-[0.92]" };

  return (
    <div className={cn("relative", deckThumbnailStackPadding(gallerySize))}>
      <div className="relative aspect-[16/10]">
        {stackPaths.map((path, index) => (
          <div
            key={`${path}-${index}`}
            className={cn(
              "absolute inset-0 overflow-hidden rounded-lg bg-muted shadow-panel",
              index === 0 && "z-30",
              index === 1 && cn("z-20 opacity-90", layerOffset.second),
              index === 2 && cn("z-10 opacity-75", layerOffset.third)
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(path) ?? ""} alt="" className="h-full w-full object-cover object-top" />
          </div>
        ))}
        {slideCount > 1 ? (
          <div className="absolute bottom-1.5 right-1.5 z-40 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-panel backdrop-blur">
            +{Math.max(slideCount - 1, 0)} more
          </div>
        ) : null}
      </div>
    </div>
  );
}
