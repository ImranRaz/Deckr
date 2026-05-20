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
  deckCardIsCompact,
  deckCardPadding,
  deckThumbnailStackPadding
} from "@/lib/gallery-size";
import type { ApiCollection, CatalogSummary } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export type StackedThumbnailSize = "compact" | "sidebar" | "gallery";

export function catalogPreviewPaths(catalog: CatalogSummary): string[] {
  if (catalog.previewSlideThumbnails.length) return catalog.previewSlideThumbnails;
  return catalog.previewThumbnailPath ? [catalog.previewThumbnailPath] : [];
}

export function collectionPreviewPaths(collection: ApiCollection): string[] {
  const orderedItems = [...collection.items].sort((a, b) => a.position - b.position);
  const paths: string[] = [];

  if (collection.previewSlideAssetId) {
    const previewItem = orderedItems.find((item) => item.slideAssetId === collection.previewSlideAssetId);
    const previewPath = previewItem?.slideAsset?.thumbnailPath;
    if (previewPath) paths.push(previewPath);
  }

  for (const item of orderedItems) {
    const path = item.slideAsset?.thumbnailPath;
    if (!path || paths.includes(path)) continue;
    paths.push(path);
    if (paths.length >= 3) break;
  }

  return paths;
}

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
  const thumbnails = catalogPreviewPaths(catalog);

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
      <StackedThumbnails
        paths={thumbnails}
        slideCount={catalog.slideCount}
        size="gallery"
        gallerySize={gallerySize}
      />
      <div className={cn(deckCardContentSpacing(gallerySize), "flex min-h-0 flex-1 flex-col")}>
        <div
          className={cn(
            "flex shrink-0 gap-2",
            compact ? "min-h-[2.5rem] flex-col items-start" : "min-h-[2.75rem] items-start justify-between"
          )}
        >
          <h3
            className={cn(
              "min-w-0 flex-1 font-semibold leading-snug text-foreground",
              compact ? "line-clamp-2 text-xs" : "line-clamp-2 text-sm"
            )}
          >
            {catalogDisplayName(catalog)}
          </h3>
          <ApprovalBadge status={catalog.approvalStatus} />
        </div>

        {!deckCardHideMetaBadges(gallerySize) ? (
          <>
            <div className="flex h-6 shrink-0 items-center overflow-hidden">
              <Badge tone="blue" className="max-w-full truncate">
                <Layers3 className="mr-1 h-3 w-3 shrink-0" />
                {catalog.slideCount} slides
              </Badge>
            </div>
            <p className="h-4 shrink-0 text-xs leading-4 text-muted-foreground">
              {formatDate(catalog.createdAt)}
            </p>
          </>
        ) : (
          <p className="h-4 shrink-0 text-[11px] leading-4 text-muted-foreground">
            {catalog.slideCount} slides · {formatDate(catalog.createdAt)}
          </p>
        )}

        {showActions ? (
          <Button
            variant="outline"
            size={compact ? "sm" : "md"}
            className={cn("mt-auto w-full shrink-0", compact && "h-8 text-xs")}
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
    "flex h-full flex-col rounded-xl text-left transition hover:bg-muted/40",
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

function galleryStackStep(gallerySize: GalleryTileSize): number {
  if (gallerySize === "small") return 4;
  if (gallerySize === "medium") return 5;
  return 6;
}

function layerStyle(
  index: number,
  size: StackedThumbnailSize,
  maxOffset: number,
  step: number,
  showStack: boolean
): import("react").CSSProperties {
  if (size === "gallery") {
    if (!showStack) {
      return { left: 0, top: 0, right: 0, bottom: 0 };
    }
    const offset = index * step;
    return {
      left: offset,
      top: offset,
      right: maxOffset - offset,
      bottom: maxOffset - offset
    };
  }

  const offset = index * step;
  return { left: offset, top: offset };
}

const STACK_Z = ["z-30", "z-20", "z-10"] as const;
const STACK_SHADOW = ["shadow-md", "shadow-sm", "shadow-sm"] as const;

export function StackedThumbnails({
  paths,
  slideCount,
  size,
  gallerySize = "large",
  className
}: {
  paths: string[];
  slideCount: number;
  size: StackedThumbnailSize;
  gallerySize?: GalleryTileSize;
  className?: string;
}) {
  const showStack = slideCount > 1;
  const layerCount = showStack ? 3 : paths.length ? 1 : 0;
  const step = size === "gallery" ? galleryStackStep(gallerySize) : size === "sidebar" ? 6 : 5;
  const maxOffset = step * 2;
  const rounded = size === "compact" ? "rounded-md" : "rounded-lg";
  const iconClass = size === "gallery" ? "h-5 w-5" : size === "sidebar" ? "h-4 w-4" : "h-3.5 w-3.5";

  if (!layerCount) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center bg-muted text-muted-foreground",
          rounded,
          size === "compact" && "h-10 w-[4.75rem]",
          size === "sidebar" && "h-[72px] w-32",
          size === "gallery" && "aspect-[16/10] w-full",
          className
        )}
      >
        <Layers3 className={iconClass} aria-hidden="true" />
      </div>
    );
  }

  const layers = Array.from({ length: layerCount }, (_, index) => paths[index] ?? paths[0] ?? null);

  const containerClass = cn(
    "relative shrink-0",
    size === "compact" && (showStack ? "h-[3.25rem] w-[6rem]" : "h-10 w-[4.75rem]"),
    size === "sidebar" && (showStack ? "h-[84px] w-[8.5rem]" : "h-[72px] w-32"),
    size === "gallery" && cn("w-full", showStack && deckThumbnailStackPadding(gallerySize)),
    className
  );

  const cardClass = cn(
    "absolute overflow-hidden bg-white",
    rounded,
    size === "compact" && "h-10 w-[4.75rem]",
    size === "sidebar" && "h-[72px] w-32"
  );

  const stackArea = (
    <>
      {layers.map((path, index) => {
        const isFront = index === 0;

        return (
          <div
            key={`${path ?? "sheet"}-${index}`}
            className={cn(
              cardClass,
              STACK_Z[index],
              STACK_SHADOW[index],
              !isFront && "brightness-[0.97]"
            )}
            style={layerStyle(index, size, maxOffset, step, showStack)}
          >
            {path ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={mediaUrl(path) ?? ""}
                alt=""
                className="h-full w-full bg-white object-contain object-top [image-rendering:-webkit-optimize-contrast]"
              />
            ) : (
              <div className="h-full w-full bg-muted/80" />
            )}
          </div>
        );
      })}
      {size === "gallery" && showStack && slideCount > 1 ? (
        <div className="absolute bottom-1.5 right-1.5 z-40 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-panel backdrop-blur">
          +{Math.max(slideCount - 1, 0)} more
        </div>
      ) : null}
    </>
  );

  if (size === "gallery") {
    return (
      <div className={containerClass} aria-hidden="true">
        <div
          className="relative w-full"
          style={showStack ? { paddingRight: maxOffset, paddingBottom: maxOffset } : undefined}
        >
          <div className="relative aspect-[16/10] w-full">{stackArea}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass} aria-hidden="true">
      {stackArea}
    </div>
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
  return (
    <StackedThumbnails paths={paths} slideCount={slideCount} size="gallery" gallerySize={gallerySize} />
  );
}

export function CompactStackedThumbnails({
  paths,
  slideCount,
  className
}: {
  paths: string[];
  slideCount: number;
  className?: string;
}) {
  return (
    <StackedThumbnails paths={paths} slideCount={slideCount} size="compact" className={className} />
  );
}

export function SidebarStackedThumbnails({
  paths,
  slideCount,
  className
}: {
  paths: string[];
  slideCount: number;
  className?: string;
}) {
  return (
    <StackedThumbnails paths={paths} slideCount={slideCount} size="sidebar" className={className} />
  );
}
