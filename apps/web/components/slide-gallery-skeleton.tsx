import { Skeleton } from "@/components/ui/skeleton";
import { galleryGridClass, type GalleryTileSize } from "@/lib/gallery-size";
import { cn } from "@/lib/utils";

export function SlideGallerySkeleton({
  gallerySize = "large",
  count = 12,
  className
}: {
  gallerySize?: GalleryTileSize;
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn(galleryGridClass(gallerySize), className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <article key={index} className="min-w-0 space-y-3">
          <Skeleton className="aspect-[16/9] w-full rounded-lg" />
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
        </article>
      ))}
    </div>
  );
}
