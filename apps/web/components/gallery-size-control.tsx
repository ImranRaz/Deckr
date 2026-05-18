"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleGroupStyles } from "@/components/ui/toggle-group";
import {
  GALLERY_TILE_SIZES,
  type GalleryTileSize,
  gallerySizeFromIndex,
  gallerySizeIndex
} from "@/lib/gallery-size";
import { cn } from "@/lib/utils";

const SIZE_LABELS: Record<GalleryTileSize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large"
};

export function GallerySizeControl({
  value,
  onChange,
  className,
  "aria-hidden": ariaHidden
}: {
  value: GalleryTileSize;
  onChange: (size: GalleryTileSize) => void;
  className?: string;
  "aria-hidden"?: boolean;
}) {
  const index = gallerySizeIndex(value);
  const canShrink = index > 0;
  const canGrow = index < GALLERY_TILE_SIZES.length - 1;

  function setIndex(nextIndex: number) {
    onChange(gallerySizeFromIndex(nextIndex));
  }

  return (
    <div
      className={cn(toggleGroupStyles.root, "min-w-[11.5rem] gap-2 px-2", className)}
      aria-label="Gallery thumbnail size"
      aria-hidden={ariaHidden}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 rounded-full"
        disabled={!canShrink}
        onClick={() => setIndex(index - 1)}
        aria-label="Smaller thumbnails"
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>

      <div className="flex min-w-0 flex-1 flex-col gap-1 px-0.5">
        <input
          type="range"
          min={0}
          max={GALLERY_TILE_SIZES.length - 1}
          step={1}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          className="gallery-size-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-foreground"
          aria-valuemin={0}
          aria-valuemax={GALLERY_TILE_SIZES.length - 1}
          aria-valuenow={index}
          aria-valuetext={SIZE_LABELS[value]}
        />
        <div className="flex justify-between text-[10px] font-medium leading-none text-muted-foreground">
          {GALLERY_TILE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onChange(size)}
              className={cn(
                "rounded px-1 transition hover:text-foreground",
                value === size && "font-semibold text-foreground"
              )}
              aria-pressed={value === size}
            >
              {size === "small" ? "S" : size === "medium" ? "M" : "L"}
            </button>
          ))}
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 rounded-full"
        disabled={!canGrow}
        onClick={() => setIndex(index + 1)}
        aria-label="Larger thumbnails"
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
