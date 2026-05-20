"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, Check, GripVertical, ImageIcon, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";

import { CollectionExportPanel } from "@/components/collection-export-panel";
import { GallerySizeControl } from "@/components/gallery-size-control";
import { RenameCollectionDialog } from "@/components/rename-collection-dialog";
import { UploadedCatalogsWorkspace } from "@/components/uploaded-catalogs-workspace";
import { collectionPreviewPaths, SidebarStackedThumbnails } from "@/components/deck-catalog-card";
import { assetDisplayLabel, SlideCard } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createCollection,
  deleteCollection,
  fetchCollections,
  removeCollectionItem,
  reorderCollectionItems,
  updateCollection
} from "@/lib/api";
import {
  type GalleryTileSize,
  galleryGridClass,
  readStoredCollectionGallerySize,
  slideCardIsCompact,
  slideCardUsesDense,
  storeCollectionGallerySize
} from "@/lib/gallery-size";
import type { ApiCollection, CollectionItem, SlideAsset } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const DEFAULT_COLLECTION_DESCRIPTION = "Reusable proposal shell collection.";

type CollectionsTab = "catalogs" | "collections";

export function LiveCollectionsWorkspace({
  initialCollectionId
}: {
  initialCollectionId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab: CollectionsTab =
    searchParams.get("tab") === "catalogs" ? "catalogs" : "collections";

  const [collections, setCollections] = useState<ApiCollection[]>([]);
  const [selectedId, setSelectedId] = useState(initialCollectionId ?? "");
  const [online, setOnline] = useState(false);
  const [newName, setNewName] = useState("");
  const [collectionQuery, setCollectionQuery] = useState("");
  const [message, setMessage] = useState("Loading collections");
  const [busy, setBusy] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [gallerySize, setGallerySize] = useState<GalleryTileSize>("large");

  useEffect(() => {
    setGallerySize(readStoredCollectionGallerySize());
  }, []);

  async function refresh() {
    setBusy(true);
    try {
      const response = await fetchCollections();
      setCollections(response);
      setSelectedId((current) =>
        response.some((collection) => collection.id === current)
          ? current
          : initialCollectionId && response.some((collection) => collection.id === initialCollectionId)
            ? initialCollectionId
            : response[0]?.id ?? ""
      );
      setOnline(true);
      setMessage(response.length ? "Live API collections" : "No collections yet. Add slides from the catalog basket.");
    } catch {
      setCollections([]);
      setOnline(false);
      setMessage("API unavailable. Start the backend to view real collections.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const selectedCollection = useMemo(
    () => collections.find((collection) => collection.id === selectedId) ?? collections[0],
    [collections, selectedId]
  );

  const filteredCollections = useMemo(() => {
    const normalizedQuery = collectionQuery.trim().toLowerCase();
    if (!normalizedQuery) return collections;

    return collections.filter((collection) => {
      const preview = collectionPreviewAsset(collection);
      const haystack = [
        collection.name,
        collection.description,
        preview?.title,
        preview?.taxonomyCategory,
        preview?.sourceDeckClientName
      ].filter(Boolean).join(" ").toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [collections, collectionQuery]);

  const orderedItems = useMemo(
    () => orderedCollectionItems(selectedCollection),
    [selectedCollection]
  );

  const assetIds = orderedItems.map((item) => item.slideAssetId);

  async function handleCreateCollection() {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const collection = await createCollection({
        name: newName.trim()
      });
      setCollections((current) => [collection, ...current]);
      setSelectedId(collection.id);
      setNewName("");
      setOnline(true);
      setMessage("Collection created");
    } catch {
      setMessage("Collection creation failed. Check that the API is running.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCollection(collection: ApiCollection) {
    const confirmed = window.confirm(`Delete "${collection.name}"? This removes the collection, not the source slides.`);
    if (!confirmed) return;

    setBusy(true);
    try {
      await deleteCollection(collection.id);
      setCollections((current) => {
        const next = current.filter((item) => item.id !== collection.id);
        setSelectedId((currentSelectedId) => currentSelectedId === collection.id ? next[0]?.id ?? "" : currentSelectedId);
        return next;
      });
      setMessage("Collection deleted");
    } catch {
      setMessage("Could not delete collection.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSetPreview(slideAssetId: string) {
    if (!selectedCollection) return;

    setBusy(true);
    try {
      const collection = await updateCollection(selectedCollection.id, {
        previewSlideAssetId: slideAssetId
      });
      setCollections((current) => current.map((item) => item.id === collection.id ? collection : item));
      setMessage("Collection preview updated");
    } catch {
      setMessage("Could not update collection preview.");
    } finally {
      setBusy(false);
    }
  }

  function handleGallerySizeChange(size: GalleryTileSize) {
    setGallerySize(size);
    storeCollectionGallerySize(size);
  }

  async function handleReorder(itemIds: string[]) {
    if (!selectedCollection) return;

    const previousCollections = collections;
    const itemsById = new Map(selectedCollection.items.map((item) => [item.id, item]));

    setCollections((current) =>
      current.map((collection) =>
        collection.id === selectedCollection.id
          ? {
              ...collection,
              items: itemIds
                .map((id, index) => {
                  const item = itemsById.get(id);
                  return item ? { ...item, position: index + 1 } : null;
                })
                .filter((item): item is CollectionItem => item !== null)
            }
          : collection
      )
    );

    setBusy(true);
    try {
      const collection = await reorderCollectionItems(selectedCollection.id, itemIds);
      setCollections((current) => current.map((item) => (item.id === collection.id ? collection : item)));
      setMessage("Slide order updated");
    } catch {
      setCollections(previousCollections);
      setMessage("Could not save slide order.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(itemId: string) {
    if (!selectedCollection) {
      setMessage("Select a collection before removing items.");
      return;
    }
    setBusy(true);
    try {
      await removeCollectionItem(selectedCollection.id, itemId);
      await refresh();
      setMessage("Slide removed from collection");
    } catch {
      setMessage("Could not remove collection item.");
    } finally {
      setBusy(false);
    }
  }

  function setTab(tab: CollectionsTab) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "collections") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const query = params.toString();
    router.replace(query ? `/collections?${query}` : "/collections");
  }

  if (activeTab === "catalogs") {
    return (
      <div className="space-y-4">
        <CollectionsTabBar activeTab={activeTab} onChange={setTab} />
        <UploadedCatalogsWorkspace />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <CollectionsTabBar activeTab={activeTab} onChange={setTab} />
      <div className="grid gap-8 xl:grid-cols-[400px_1fr_300px]">
      <aside className="min-w-0 border-r border-border pr-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">My collections</h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">{message}</p>
          </div>
          <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={collectionQuery}
            onChange={(event) => setCollectionQuery(event.target.value)}
            className="pl-9"
            placeholder="Find collection"
          />
        </div>
        <div className="mt-3 flex gap-2">
          <Input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="New collection" />
          <Button size="icon" onClick={handleCreateCollection} disabled={busy || !newName.trim()} aria-label="Create collection">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          </Button>
        </div>

        <div className="deckr-scrollbar mt-4 max-h-[760px] space-y-2 overflow-auto pr-1">
          {filteredCollections.map((collection) => (
            <CollectionListItem
              key={collection.id}
              collection={collection}
              selected={selectedCollection?.id === collection.id}
              onSelect={() => setSelectedId(collection.id)}
              onDelete={() => void handleDeleteCollection(collection)}
              disabled={busy}
            />
          ))}
        </div>
        {!filteredCollections.length ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface p-4 text-sm leading-6 text-muted-foreground">
            {collections.length ? "No collections match this filter." : "No collections yet. Create one here or add slides from the catalog basket."}
          </div>
        ) : null}
      </aside>

      <section className="min-w-0">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold">
                {selectedCollection?.name ?? "No collection selected"}
              </h2>
              {selectedCollection ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 shrink-0 px-2 text-xs"
                  onClick={() => setRenameOpen(true)}
                  disabled={busy}
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" />
                  Edit
                </Button>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {orderedItems.length} selected slide asset{orderedItems.length === 1 ? "" : "s"}
            </p>
            {orderedItems.length > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Hover a slide for preview, remove, and reorder. PowerPoint export follows this sequence.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {orderedItems.length > 0 ? (
              <GallerySizeControl value={gallerySize} onChange={handleGallerySizeChange} />
            ) : null}
            <Button variant="outline" onClick={refresh} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Refresh
            </Button>
            {selectedCollection ? (
              <Button variant="danger" onClick={() => void handleDeleteCollection(selectedCollection)} disabled={busy}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
          </div>
        </div>
        {orderedItems.length > 0 ? (
          <CollectionSlidesGrid
            items={orderedItems}
            collection={selectedCollection}
            gallerySize={gallerySize}
            busy={busy}
            onReorder={(itemIds) => void handleReorder(itemIds)}
            onSetPreview={(slideAssetId) => void handleSetPreview(slideAssetId)}
            onRemove={(itemId) => void handleRemove(itemId)}
          />
        ) : null}
        {!orderedItems.length ? (
          <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            This collection is empty. Add slides from the catalog basket.
          </div>
        ) : null}
      </section>

      <CollectionExportPanel
        collectionId={selectedCollection?.id}
        assetIds={assetIds}
      />

      <RenameCollectionDialog
        collection={selectedCollection ?? null}
        open={renameOpen}
        onOpenChange={setRenameOpen}
        onRenamed={(collection) => {
          setCollections((current) =>
            current.map((item) => (item.id === collection.id ? collection : item))
          );
          setMessage("Collection renamed");
        }}
      />
      </div>
    </div>
  );
}

function CollectionsTabBar({
  activeTab,
  onChange
}: {
  activeTab: CollectionsTab;
  onChange: (tab: CollectionsTab) => void;
}) {
  return (
    <div className="inline-flex h-10 items-center rounded-full border border-border bg-surface p-1 shadow-control">
      <button
        type="button"
        onClick={() => onChange("catalogs")}
        className={cn(
          "rounded-full px-4 py-1.5 text-sm font-medium transition",
          activeTab === "catalogs"
            ? "bg-foreground text-background"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        Uploaded catalogs
      </button>
      <button
        type="button"
        onClick={() => onChange("collections")}
        className={cn(
          "rounded-full px-4 py-1.5 text-sm font-medium transition",
          activeTab === "collections"
            ? "bg-foreground text-background"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        My collections
      </button>
    </div>
  );
}

function CollectionListItem({
  collection,
  selected,
  onSelect,
  onDelete,
  disabled
}: {
  collection: ApiCollection;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  disabled: boolean;
}) {
  const previewAsset = collectionPreviewAsset(collection);
  const subtitle = collectionSubtitle(collection, previewAsset);

  return (
    <div
      className={cn(
        "w-full rounded-xl border border-border p-3 text-left transition",
        selected ? "bg-muted" : "bg-surface hover:bg-muted/40"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onSelect}
          className="shrink-0 text-left"
        >
          <SidebarStackedThumbnails
            paths={collectionPreviewPaths(collection)}
            slideCount={collection.items.length}
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={onSelect}
              className="min-w-0 flex-1 text-left"
            >
              <div className="truncate text-sm font-semibold">{collection.name}</div>
              <div className="mt-1 truncate text-xs text-muted-foreground">{subtitle}</div>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <button
                type="button"
                onClick={onDelete}
                disabled={disabled}
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={`Delete ${collection.name}`}
                title={`Delete ${collection.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onSelect}
            className="mt-3 block w-full text-left"
          >
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="blue">{collection.items.length} slides</Badge>
              {collection.previewSlideAssetId ? <Badge>Custom preview</Badge> : null}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">{formatDate(collection.createdAt)}</div>
          </button>
        </div>
      </div>
    </div>
  );
}

function CollectionSlidesGrid({
  items,
  collection,
  gallerySize,
  busy,
  onReorder,
  onSetPreview,
  onRemove
}: {
  items: CollectionItem[];
  collection?: ApiCollection;
  gallerySize: GalleryTileSize;
  busy: boolean;
  onReorder: (itemIds: string[]) => void;
  onSetPreview: (slideAssetId: string) => void;
  onRemove: (itemId: string) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const dense = slideCardUsesDense(gallerySize);
  const compact = slideCardIsCompact(gallerySize);
  const activeItem = activeId ? items.find((item) => item.id === activeId) : undefined;
  const activeAsset = activeItem?.slideAsset;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = itemIds.indexOf(String(active.id));
    const newIndex = itemIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;

    onReorder(arrayMove(items, oldIndex, newIndex).map((item) => item.id));
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={itemIds} strategy={rectSortingStrategy}>
        <div className={cn(galleryGridClass(gallerySize), "items-stretch")}>
          {items.map((item, index) =>
            item.slideAsset ? (
              <SortableCollectionSlide
                key={item.id}
                item={item}
                asset={item.slideAsset}
                activeId={activeId}
                fallbackPreview={index === 0 && !collection?.previewSlideAssetId}
                isPreview={collection?.previewSlideAssetId === item.slideAssetId}
                busy={busy}
                dense={dense}
                compact={compact}
                onSetPreview={() => onSetPreview(item.slideAssetId)}
                onRemove={() => onRemove(item.id)}
              />
            ) : null
          )}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={{ duration: 180, easing: "ease-out" }}>
        {activeAsset ? (
          <div className="w-[min(100%,18rem)] rotate-1 scale-[1.02] cursor-grabbing rounded-lg shadow-panel ring-2 ring-accent/30">
            <SlideCard asset={activeAsset} dense={dense} compact={compact} hideStatus />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function SortableCollectionSlide({
  item,
  asset,
  activeId,
  fallbackPreview,
  isPreview,
  busy,
  dense,
  compact,
  onSetPreview,
  onRemove
}: {
  item: CollectionItem;
  asset: SlideAsset;
  activeId: string | null;
  fallbackPreview: boolean;
  isPreview: boolean;
  busy: boolean;
  dense: boolean;
  compact: boolean;
  onSetPreview: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: item.id, disabled: busy });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const showInsertMarker = Boolean(activeId && isOver && activeId !== item.id);

  return (
    <div ref={setNodeRef} style={style} className="relative touch-none">
      {showInsertMarker ? (
        <div
          className="pointer-events-none absolute inset-y-3 -left-1 z-30 w-0.5 rounded-full bg-accent shadow-[0_0_0_1px_hsl(var(--accent))]"
          aria-hidden
        />
      ) : null}
      <CollectionSlideItem
        asset={asset}
        fallbackPreview={fallbackPreview}
        isPreview={isPreview}
        busy={busy}
        dense={dense}
        compact={compact}
        isDragging={isDragging}
        dragHandleRef={setActivatorNodeRef}
        dragListeners={listeners}
        dragAttributes={attributes}
        onSetPreview={onSetPreview}
        onRemove={onRemove}
      />
    </div>
  );
}

function CollectionSlideItem({
  asset,
  fallbackPreview,
  isPreview,
  busy,
  dense,
  compact,
  isDragging,
  dragHandleRef,
  dragListeners,
  dragAttributes,
  onSetPreview,
  onRemove
}: {
  asset: SlideAsset;
  fallbackPreview: boolean;
  isPreview: boolean;
  busy: boolean;
  dense: boolean;
  compact: boolean;
  isDragging: boolean;
  dragHandleRef: (element: HTMLElement | null) => void;
  dragListeners: DraggableSyntheticListeners;
  dragAttributes: DraggableAttributes;
  onSetPreview: () => void;
  onRemove: () => void;
}) {
  const preview = fallbackPreview || isPreview;
  const actionButtonClass = dense
    ? "inline-flex h-7 w-7 items-center justify-center rounded-full border shadow-panel backdrop-blur transition"
    : "inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-panel backdrop-blur transition";

  return (
    <div className={cn("group/collection-slide relative rounded-lg", isDragging && "opacity-35")}>
      <SlideCard asset={asset} dense={dense} compact={compact} hideStatus />
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-20 aspect-[16/9] transition-opacity duration-150",
          "pointer-events-none opacity-0",
          "group-hover/collection-slide:pointer-events-auto group-hover/collection-slide:opacity-100",
          "focus-within:pointer-events-auto focus-within:opacity-100",
          isDragging && "!pointer-events-none !opacity-0"
        )}
      >
        <button
          type="button"
          ref={dragHandleRef}
          {...dragListeners}
          {...dragAttributes}
          disabled={busy}
          className={cn(
            "absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 cursor-grab items-center gap-1.5 rounded-full border border-border",
            "bg-surface/95 px-2.5 py-1.5 text-xs font-medium text-foreground shadow-panel backdrop-blur",
            "transition active:cursor-grabbing hover:bg-muted",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
          aria-label={`Drag ${assetDisplayLabel(asset)} to reorder`}
          title="Drag to reorder"
        >
          <GripVertical className="h-3.5 w-3.5" />
          {null}
        </button>
        <button
          type="button"
          className={cn(
            actionButtonClass,
            "absolute left-2 top-2 z-20",
            preview
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-surface/95 text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          onClick={onSetPreview}
          disabled={busy || preview}
          aria-label={`Use ${assetDisplayLabel(asset)} as collection preview`}
          title="Set as collection preview"
        >
          {preview ? <Check className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          className={cn(
            actionButtonClass,
            "absolute right-2 top-2 z-20 border-border bg-surface/95 text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          onClick={onRemove}
          disabled={busy}
          aria-label={`Remove ${assetDisplayLabel(asset)}`}
          title="Remove from collection"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function orderedCollectionItems(collection?: ApiCollection): CollectionItem[] {
  return [...(collection?.items ?? [])].sort((a, b) => a.position - b.position);
}

function collectionPreviewAsset(collection: ApiCollection): SlideAsset | null {
  const orderedItems = orderedCollectionItems(collection);
  const previewItem = collection.previewSlideAssetId
    ? orderedItems.find((item) => item.slideAssetId === collection.previewSlideAssetId)
    : undefined;
  return previewItem?.slideAsset ?? orderedItems.find((item) => item.slideAsset)?.slideAsset ?? null;
}

function collectionSubtitle(collection: ApiCollection, previewAsset: SlideAsset | null): string {
  const description = collection.description.trim();
  if (description && description !== DEFAULT_COLLECTION_DESCRIPTION) {
    return description;
  }
  return previewAsset ? assetDisplayLabel(previewAsset) : "No description";
}
