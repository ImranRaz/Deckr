"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Download,
  FolderPlus,
  Layers,
  Loader2,
  Plus,
  Trash2,
  X
} from "lucide-react";

import { SlideThumbnail, assetDisplayLabel } from "@/components/slide-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addCollectionItem,
  createCollection,
  exportPptx,
  fetchCollections
} from "@/lib/api";
import type { ApiCollection, SlideAsset } from "@/lib/types";

const BASKET_STORAGE_KEY = "deckr.catalogBasket.v1";

type BasketContextValue = {
  assets: SlideAsset[];
  add: (asset: SlideAsset) => void;
  clear: () => void;
  isSelected: (assetId: string) => boolean;
  remove: (assetId: string) => void;
  toggle: (asset: SlideAsset) => void;
};

const BasketContext = createContext<BasketContextValue | undefined>(undefined);

function readStoredBasket(): SlideAsset[] {
  if (typeof window === "undefined") return [];

  try {
    const rawValue = window.sessionStorage.getItem(BASKET_STORAGE_KEY);
    if (!rawValue) return [];
    const parsed = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SlideAsset => {
      return Boolean(item && typeof item === "object" && "id" in item);
    });
  } catch {
    return [];
  }
}

function writeStoredBasket(assets: SlideAsset[]) {
  if (typeof window === "undefined") return;

  if (assets.length) {
    window.sessionStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(assets));
  } else {
    window.sessionStorage.removeItem(BASKET_STORAGE_KEY);
  }
}

export function CatalogBasketProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const hadAssets = useRef(false);

  useEffect(() => {
    setAssets(readStoredBasket());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    if (assets.length) {
      window.sessionStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(assets));
    } else {
      window.sessionStorage.removeItem(BASKET_STORAGE_KEY);
    }
  }, [assets, hydrated]);

  useEffect(() => {
    if (assets.length && !hadAssets.current) {
      setExpanded(true);
    }
    if (!assets.length) {
      setExpanded(false);
    }
    hadAssets.current = assets.length > 0;
  }, [assets.length]);

  const add = useCallback((asset: SlideAsset) => {
    setAssets((current) => {
      const existingIndex = current.findIndex((item) => item.id === asset.id);
      if (existingIndex === -1) {
        const next = [...current, asset];
        writeStoredBasket(next);
        return next;
      }

      const next = [...current];
      next[existingIndex] = asset;
      writeStoredBasket(next);
      return next;
    });
  }, []);

  const remove = useCallback((assetId: string) => {
    setAssets((current) => {
      const next = current.filter((asset) => asset.id !== assetId);
      writeStoredBasket(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    writeStoredBasket([]);
    setAssets([]);
  }, []);

  const isSelected = useCallback(
    (assetId: string) => assets.some((asset) => asset.id === assetId),
    [assets]
  );

  const toggle = useCallback(
    (asset: SlideAsset) => {
      if (isSelected(asset.id)) {
        remove(asset.id);
      } else {
        add(asset);
      }
    },
    [add, isSelected, remove]
  );

  const value = useMemo(
    () => ({ assets, add, clear, isSelected, remove, toggle }),
    [add, assets, clear, isSelected, remove, toggle]
  );

  const shouldShowTray = Boolean(pathname?.startsWith("/catalog"));

  return (
    <BasketContext.Provider value={value}>
      {children}
      {shouldShowTray && assets.length ? (
        <CatalogBasketTray
          assets={assets}
          clear={clear}
          expanded={expanded}
          remove={remove}
          setExpanded={setExpanded}
        />
      ) : null}
    </BasketContext.Provider>
  );
}

export function useSlideBasket() {
  const context = useContext(BasketContext);
  if (!context) {
    throw new Error("useSlideBasket must be used within CatalogBasketProvider");
  }
  return context;
}

function CatalogBasketTray({
  assets,
  clear,
  expanded,
  remove,
  setExpanded
}: {
  assets: SlideAsset[];
  clear: () => void;
  expanded: boolean;
  remove: (assetId: string) => void;
  setExpanded: Dispatch<SetStateAction<boolean>>;
}) {
  const [collections, setCollections] = useState<ApiCollection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState("");
  const [newCollectionName, setNewCollectionName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const countLabel = assets.length === 1 ? "1 selected slide" : `${assets.length} selected slides`;
  const visibleThumbnails = assets.slice(0, 4);

  async function refreshCollections() {
    try {
      const response = await fetchCollections();
      setCollections(response);
      setSelectedCollectionId((current) => current || response[0]?.id || "");
    } catch {
      setCollections([]);
      setMessage("Collections unavailable. Check that the API is running.");
    }
  }

  useEffect(() => {
    void refreshCollections();
  }, []);

  async function handleCreateCollection() {
    if (!newCollectionName.trim()) return;
    setBusy(true);
    setMessage("Creating collection");
    try {
      const collection = await createCollection({
        name: newCollectionName.trim(),
        description: "Created from the catalog basket."
      });
      setCollections((current) => [collection, ...current]);
      setSelectedCollectionId(collection.id);
      setNewCollectionName("");
      setMessage("Collection created");
    } catch {
      setMessage("Collection creation failed. Check that the API is running.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddToCollection() {
    if (!selectedCollectionId || !assets.length) return;
    setBusy(true);
    setMessage("Adding slides to collection");
    try {
      await Promise.all(
        assets.map((asset, index) =>
          addCollectionItem(selectedCollectionId, asset.id, index + 1)
        )
      );
      clear();
      setMessage("");
    } catch {
      setMessage("Could not add slides. Use a live API collection or create a new one.");
    } finally {
      setBusy(false);
    }
  }

  async function handleExport() {
    if (!assets.length) return;
    setBusy(true);
    setMessage("Exporting basket");
    try {
      const blob = await exportPptx({
        assetIds: assets.map((asset) => asset.id),
        fileName: "deckr-basket-export.pptx"
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "deckr-basket-export.pptx";
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage("");
    } catch {
      setMessage("Export failed. The selected slides must exist in the API catalog.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside
      className="deckr-basket-tray fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:w-[420px]"
      aria-label="Selected slide basket"
      aria-live="polite"
    >
      <div className="overflow-hidden rounded-lg border border-border bg-surface/95 shadow-[0_24px_80px_rgba(0,0,0,0.14),0_10px_28px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.03)] backdrop-blur-xl transition-[box-shadow,transform,opacity] duration-300 ease-out">
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Layers className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Deck basket</span>
              <span className="block truncate text-xs text-muted-foreground">{countLabel}</span>
            </span>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </span>
          </button>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            onClick={clear}
            aria-label="Clear selected slides"
            title="Clear basket"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {!expanded ? (
          <div className="deckr-basket-content flex items-center gap-3 border-t border-border px-3 py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              {visibleThumbnails.map((asset) => (
                <div key={asset.id} className="w-14 shrink-0">
                  <SlideThumbnail asset={asset} className="rounded-md shadow-control" />
                </div>
              ))}
              {assets.length > visibleThumbnails.length ? (
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-border bg-background px-2 text-xs font-medium text-muted-foreground">
                  +{assets.length - visibleThumbnails.length}
                </span>
              ) : null}
            </div>
            <Button variant="primary" disabled={busy} onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        ) : (
          <>
            <div className="deckr-basket-content max-h-[min(38dvh,320px)] space-y-1 overflow-y-auto border-t border-border p-2 deckr-scrollbar">
              {assets.map((asset, index) => {
                const displayLabel = assetDisplayLabel(asset);
                return (
                  <div key={asset.id} className="flex items-center gap-3 rounded-md px-1.5 py-2 transition hover:bg-muted">
                    <div className="w-20 shrink-0">
                      <SlideThumbnail asset={asset} className="rounded-md shadow-control" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-muted-foreground">Slide {index + 1}</div>
                      <div className="mt-0.5 line-clamp-1 text-sm font-semibold leading-5">{displayLabel}</div>
                      <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {asset.sourceDeckClientName || "Client pending"} / Source slide {asset.slideNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background hover:text-foreground"
                      onClick={() => remove(asset.id)}
                      aria-label={`Remove ${displayLabel} from basket`}
                      title="Remove slide"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="deckr-basket-content space-y-2 border-t border-border p-3">
              <select
                value={selectedCollectionId}
                onChange={(event) => setSelectedCollectionId(event.target.value)}
                className="h-9 w-full rounded-full border border-border bg-surface px-3 text-sm shadow-control outline-none"
              >
                <option value="">Select collection</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <Input
                  value={newCollectionName}
                  onChange={(event) => setNewCollectionName(event.target.value)}
                  className="h-9"
                  placeholder="New collection"
                />
                <Button
                  size="icon"
                  onClick={handleCreateCollection}
                  disabled={busy || !newCollectionName.trim()}
                  aria-label="Create collection"
                >
                  <FolderPlus className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  disabled={!selectedCollectionId || busy}
                  onClick={handleAddToCollection}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Add to collection
                </Button>
                <Button variant="primary" disabled={busy} onClick={handleExport}>
                  <Download className="h-4 w-4" />
                  Export PPTX
                </Button>
              </div>
              {message ? <p className="text-xs leading-5 text-muted-foreground">{message}</p> : null}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
