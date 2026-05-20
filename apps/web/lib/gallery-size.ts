export type GalleryTileSize = "small" | "medium" | "large";

export const GALLERY_TILE_SIZES: GalleryTileSize[] = ["small", "medium", "large"];

export const GALLERY_SIZE_STORAGE_KEY = "deckr-catalog-gallery-size";
export const COLLECTION_GALLERY_SIZE_STORAGE_KEY = "deckr-collection-gallery-size";

const GALLERY_GRID: Record<GalleryTileSize, string> = {
  small:
    "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7",
  medium:
    "grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
  large:
    "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4"
};

/** Shared column layout for slide and deck galleries at each size preset. */
export function galleryGridClass(size: GalleryTileSize): string {
  return GALLERY_GRID[size];
}

/** @deprecated Use galleryGridClass */
export function slideGalleryGridClass(size: GalleryTileSize): string {
  return galleryGridClass(size);
}

/** @deprecated Use galleryGridClass */
export function deckGalleryGridClass(size: GalleryTileSize): string {
  return galleryGridClass(size);
}

export function gallerySizeIndex(size: GalleryTileSize): number {
  return GALLERY_TILE_SIZES.indexOf(size);
}

export function gallerySizeFromIndex(index: number): GalleryTileSize {
  return GALLERY_TILE_SIZES[Math.min(Math.max(index, 0), GALLERY_TILE_SIZES.length - 1)];
}

export function readStoredGallerySize(): GalleryTileSize {
  if (typeof window === "undefined") return "large";
  const stored = window.localStorage.getItem(GALLERY_SIZE_STORAGE_KEY);
  if (stored === "small" || stored === "medium" || stored === "large") {
    return stored;
  }
  return "large";
}

export function storeGallerySize(size: GalleryTileSize): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GALLERY_SIZE_STORAGE_KEY, size);
}

function readStoredGallerySizeFromKey(storageKey: string): GalleryTileSize {
  if (typeof window === "undefined") return "large";
  const stored = window.localStorage.getItem(storageKey);
  if (stored === "small" || stored === "medium" || stored === "large") {
    return stored;
  }
  return "large";
}

export function readStoredCollectionGallerySize(): GalleryTileSize {
  return readStoredGallerySizeFromKey(COLLECTION_GALLERY_SIZE_STORAGE_KEY);
}

export function storeCollectionGallerySize(size: GalleryTileSize): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COLLECTION_GALLERY_SIZE_STORAGE_KEY, size);
}

export function slideCardUsesDense(size: GalleryTileSize): boolean {
  return size !== "large";
}

export function slideCardIsCompact(size: GalleryTileSize): boolean {
  return size === "small";
}

export function deckCardIsCompact(size: GalleryTileSize): boolean {
  return size === "small";
}

export function deckCardHideSubtitle(size: GalleryTileSize): boolean {
  return size !== "large";
}

export function deckCardHideMetaBadges(size: GalleryTileSize): boolean {
  return size === "small";
}

export function deckThumbnailStackPadding(size: GalleryTileSize): string {
  if (size === "small") return "pb-2";
  if (size === "medium") return "pb-3";
  return "pb-4";
}

export function deckCardContentSpacing(size: GalleryTileSize): string {
  if (size === "small") return "mt-2 space-y-1.5";
  if (size === "medium") return "mt-2.5 space-y-2";
  return "mt-3 space-y-2";
}

export function deckCardPadding(size: GalleryTileSize): string {
  if (size === "small") return "p-1";
  if (size === "medium") return "p-1.5";
  return "p-0";
}
