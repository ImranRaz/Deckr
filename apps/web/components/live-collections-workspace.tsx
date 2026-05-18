"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, Check, ImageIcon, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { CollectionExportPanel } from "@/components/collection-export-panel";
import { RenameCollectionDialog } from "@/components/rename-collection-dialog";
import { UploadedCatalogsWorkspace } from "@/components/uploaded-catalogs-workspace";
import { assetDisplayLabel, SlideCard, SlideThumbnail } from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCollection, deleteCollection, fetchCollections, removeCollectionItem, updateCollection } from "@/lib/api";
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
          </div>
          <div className="flex gap-2">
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
        <div className="grid gap-4 md:grid-cols-2">
          {orderedItems.map((item, index) =>
            item.slideAsset ? (
              <CollectionSlideItem
                key={item.id}
                item={item}
                asset={item.slideAsset}
                fallbackPreview={index === 0 && !selectedCollection?.previewSlideAssetId}
                isPreview={selectedCollection?.previewSlideAssetId === item.slideAssetId}
                busy={busy}
                onSetPreview={() => void handleSetPreview(item.slideAssetId)}
                onRemove={() => void handleRemove(item.id)}
              />
            ) : null
          )}
        </div>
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
        "w-full rounded-xl border bg-surface p-3 text-left transition hover:bg-muted/40 hover:border-foreground/25",
        selected ? "border-foreground" : "border-border"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onSelect}
          className="shrink-0 text-left"
        >
          {previewAsset ? (
            <SlideThumbnail asset={previewAsset} frame={false} className="h-[72px] w-32 rounded-lg" />
          ) : (
            <div className="flex h-[72px] w-32 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Archive className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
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

function CollectionSlideItem({
  item,
  asset,
  fallbackPreview,
  isPreview,
  busy,
  onSetPreview,
  onRemove
}: {
  item: CollectionItem;
  asset: SlideAsset;
  fallbackPreview: boolean;
  isPreview: boolean;
  busy: boolean;
  onSetPreview: () => void;
  onRemove: () => void;
}) {
  const preview = fallbackPreview || isPreview;

  return (
    <div className="group/slide relative">
      <SlideCard asset={asset} />
      <button
        className={cn(
          "absolute left-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium shadow-panel transition",
          preview
            ? "border-accent bg-accent text-accent-foreground"
            : "border-border bg-surface/95 text-muted-foreground backdrop-blur hover:bg-muted hover:text-foreground"
        )}
        onClick={onSetPreview}
        disabled={busy || preview}
        aria-label={`Use ${assetDisplayLabel(asset)} as collection preview`}
      >
        {preview ? <Check className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
        Preview
      </button>
      <button
        className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/95 text-muted-foreground shadow-control backdrop-blur transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        onClick={onRemove}
        disabled={busy}
        aria-label={`Remove ${assetDisplayLabel(asset)}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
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
