"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Check,
  FileText,
  Filter,
  Layers3,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RefreshCw,
  Search
} from "lucide-react";

import { useSlideBasket } from "@/components/catalog-basket";
import { CatalogSearchInput } from "@/components/catalog-search-input";
import { KnowledgeAssetCard } from "@/components/knowledge-asset-card";
import { FilterPanel, type ActiveFilters, EMPTY_FILTERS, countActiveFilters } from "@/components/filter-panel";
import { DeckCatalogCard } from "@/components/deck-catalog-card";
import { GallerySizeControl } from "@/components/gallery-size-control";
import { SlideGallerySkeleton } from "@/components/slide-gallery-skeleton";
import {
  ApprovalBadge,
  SlideCard,
  SlideThumbnail,
  assetDisplayLabel,
  assetSubtitleLabel
} from "@/components/slide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchAssetFacets, fetchAssets, fetchCatalogs, fetchKnowledgeAssets } from "@/lib/api";
import {
  type GalleryTileSize,
  galleryGridClass,
  readStoredGallerySize,
  slideCardIsCompact,
  slideCardUsesDense,
  storeGallerySize
} from "@/lib/gallery-size";
import type { ApprovalStatus, AssetFacets, CatalogSummary, KnowledgeAsset, SlideAsset } from "@/lib/types";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

const SLIDES_PAGE_SIZE = 30;

type CatalogViewMode = "gallery" | "compact";
type CatalogBrowseMode = "slides" | "decks" | "documents";

function parseFiltersFromParams(params: URLSearchParams): ActiveFilters {
  return {
    clients: params.get("client")?.split(",").filter(Boolean) ?? [],
    industries: params.get("industry")?.split(",").filter(Boolean) ?? [],
    platforms: params.get("platform")?.split(",").filter(Boolean) ?? [],
    domains: params.get("domain")?.split(",").filter(Boolean) ?? [],
    taxonomyCategories: params.get("taxonomy")?.split(",").filter(Boolean) ?? [],
    slideTypes: params.get("slideType")?.split(",").filter(Boolean) ?? [],
    solutionPlanLayers: params.get("layer")?.split(",").filter(Boolean) ?? [],
    archetypes: params.get("archetype")?.split(",").filter(Boolean) ?? [],
    approvalStatus: (params.get("approval") ?? "") as ApprovalStatus | "",
    needsReview: params.get("review") === "true" ? true : params.get("review") === "false" ? false : null,
  };
}

function filtersToParams(filters: ActiveFilters): Record<string, string> {
  const p: Record<string, string> = {};
  if (filters.clients.length) p.client = filters.clients.join(",");
  if (filters.industries.length) p.industry = filters.industries.join(",");
  if (filters.platforms.length) p.platform = filters.platforms.join(",");
  if (filters.domains.length) p.domain = filters.domains.join(",");
  if (filters.taxonomyCategories.length) p.taxonomy = filters.taxonomyCategories.join(",");
  if (filters.slideTypes.length) p.slideType = filters.slideTypes.join(",");
  if (filters.solutionPlanLayers.length) p.layer = filters.solutionPlanLayers.join(",");
  if (filters.archetypes.length) p.archetype = filters.archetypes.join(",");
  if (filters.approvalStatus) p.approval = filters.approvalStatus;
  if (filters.needsReview != null) p.review = String(filters.needsReview);
  return p;
}

export function LiveCatalogWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const basket = useSlideBasket();
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);
  const assetsRef = useRef<SlideAsset[]>([]);
  const isInitialMount = useRef(true);

  const [browseMode, setBrowseMode] = useState<CatalogBrowseMode>(
    (searchParams.get("browse") as CatalogBrowseMode) || "slides"
  );
  const [catalogs, setCatalogs] = useState<CatalogSummary[]>([]);
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  assetsRef.current = assets;
  const [slideTotal, setSlideTotal] = useState(0);
  const [facets, setFacets] = useState<AssetFacets | null>(null);

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debouncedQuery = useDebouncedValue(query, 400);
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>(
    () => parseFiltersFromParams(searchParams)
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<CatalogViewMode>(
    (searchParams.get("view") as CatalogViewMode) || "gallery"
  );
  const [gallerySize, setGallerySize] = useState<GalleryTileSize>("large");

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (browseMode !== "slides") params.set("browse", browseMode);
    if (viewMode !== "gallery") params.set("view", viewMode);
    const filterParams = filtersToParams(activeFilters);
    for (const [k, v] of Object.entries(filterParams)) params.set(k, v);

    const paramString = params.toString();
    const newUrl = paramString ? `${pathname}?${paramString}` : pathname;
    router.replace(newUrl, { scroll: false });
  }, [query, activeFilters, browseMode, viewMode, pathname, router]);

  const [knowledgeAssets, setKnowledgeAssets] = useState<KnowledgeAsset[]>([]);
  const [docsTotal, setDocsTotal] = useState(0);
  const [docsLoading, setDocsLoading] = useState(false);

  const [decksLoading, setDecksLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [online, setOnline] = useState(false);
  const [message, setMessage] = useState("Loading live catalog");

  const hasMoreSlides = assets.length < slideTotal;
  const filterCount = countActiveFilters(activeFilters);

  const loadSlides = useCallback(
    async (reset: boolean) => {
      if (!reset) {
        if (loadingMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        setInitialLoading(true);
      }

      const offset = reset ? 0 : assetsRef.current.length;

      try {
        const response = await fetchAssets({
          query: debouncedQuery.trim() || undefined,
          taxonomyCategory: activeFilters.taxonomyCategories.join(",") || undefined,
          slideType: activeFilters.slideTypes.join(",") || undefined,
          solutionPlanLayer: activeFilters.solutionPlanLayers.join(",") || undefined,
          proposalArchetype: activeFilters.archetypes.join(",") || undefined,
          domain: activeFilters.domains.join(",") || undefined,
          platform: activeFilters.platforms.join(",") || undefined,
          clientName: activeFilters.clients.join(",") || undefined,
          industry: activeFilters.industries.join(",") || undefined,
          approvalStatus: activeFilters.approvalStatus || undefined,
          needsReview: activeFilters.needsReview ?? undefined,
          limit: SLIDES_PAGE_SIZE,
          offset,
        });

        setOnline(true);
        setSlideTotal(response.total);
        setAssets((current) => (reset ? response.items : [...current, ...response.items]));
        const hasFilters = countActiveFilters(activeFilters) > 0;
        setMessage(
          response.total
            ? query.trim()
              ? `${response.total} matching slide${response.total === 1 ? "" : "s"}`
              : ""
            : query.trim() || hasFilters
              ? "No slides match your search or filters."
              : "No slide assets yet. Upload a PPTX deck to start."
        );
      } catch {
        if (reset) {
          setAssets([]);
          setSlideTotal(0);
        }
        setOnline(false);
        setMessage("API unavailable. Start the backend to view real catalog assets.");
      } finally {
        setInitialLoading(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [activeFilters, debouncedQuery, query]
  );

  const refreshDecks = useCallback(async () => {
    setDecksLoading(true);
    try {
      const catalogResponse = await fetchCatalogs({
        query: query.trim() || undefined,
        limit: 100
      });
      setCatalogs(catalogResponse.items);
      setOnline(true);
      setMessage(
        catalogResponse.items.length ? "" : "No uploaded catalogs yet. Upload a PPTX deck to start."
      );
    } catch {
      setCatalogs([]);
      setOnline(false);
      setMessage("API unavailable. Start the backend to view uploaded catalogs.");
    } finally {
      setDecksLoading(false);
    }
  }, [query]);

  const refreshDocuments = useCallback(async () => {
    setDocsLoading(true);
    try {
      const response = await fetchKnowledgeAssets({
        query: debouncedQuery.trim() || undefined,
        domain: activeFilters.domains.join(",") || undefined,
        platform: activeFilters.platforms.join(",") || undefined,
        taxonomyCategory: activeFilters.taxonomyCategories.join(",") || undefined,
        approvalStatus: activeFilters.approvalStatus || undefined,
        limit: 40,
      });
      setKnowledgeAssets(response.items);
      setDocsTotal(response.total);
      setOnline(true);
      setMessage(
        response.total
          ? debouncedQuery.trim()
            ? `${response.total} matching document${response.total === 1 ? "" : "s"}`
            : ""
          : debouncedQuery.trim()
            ? "No documents match your search."
            : "No knowledge assets yet. Upload an Excel, PDF, or DOCX file to start."
      );
    } catch {
      setKnowledgeAssets([]);
      setDocsTotal(0);
      setOnline(false);
      setMessage("API unavailable. Start the backend to view knowledge assets.");
    } finally {
      setDocsLoading(false);
    }
  }, [debouncedQuery, activeFilters]);

  useEffect(() => {
    setGallerySize(readStoredGallerySize());
    void fetchAssetFacets()
      .then(setFacets)
      .catch(() => setFacets(null));
  }, []);

  useEffect(() => {
    if (browseMode === "decks") {
      void refreshDecks();
      return;
    }
    if (browseMode === "documents") {
      void refreshDocuments();
      return;
    }
    void loadSlides(true);
  }, [browseMode, debouncedQuery, activeFilters, loadSlides, refreshDecks, refreshDocuments]);

  useEffect(() => {
    if (browseMode !== "slides" || initialLoading || loadingMore || !hasMoreSlides) return;

    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadSlides(false);
        }
      },
      { rootMargin: "320px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [browseMode, hasMoreSlides, initialLoading, loadingMore, loadSlides, assets.length]);

  function handleGallerySizeChange(size: GalleryTileSize) {
    setGallerySize(size);
    storeGallerySize(size);
  }

  function handleRefresh() {
    if (browseMode === "decks") {
      void refreshDecks();
      return;
    }
    if (browseMode === "documents") {
      void refreshDocuments();
      return;
    }
    void loadSlides(true);
  }

  function handleSuggestionFilter(type: string, value: string) {
    const mapping: Record<string, keyof ActiveFilters> = {
      client: "clients",
      industry: "industries",
      platform: "platforms",
      domain: "domains",
      category: "taxonomyCategories",
    };
    const key = mapping[type];
    if (key) {
      const current = activeFilters[key] as string[];
      if (!current.includes(value)) {
        setActiveFilters({ ...activeFilters, [key]: [...current, value] });
      }
    }
    setQuery("");
  }

  function removeFilter(key: keyof ActiveFilters, value: string) {
    const current = activeFilters[key] as string[];
    setActiveFilters({ ...activeFilters, [key]: current.filter((v) => v !== value) });
  }

  const showGallerySizeControl =
    browseMode === "decks" || browseMode === "documents" || (browseMode === "slides" && viewMode === "gallery");

  const loading = browseMode === "decks" ? decksLoading : browseMode === "documents" ? docsLoading : initialLoading;

  function openAsset(asset: SlideAsset) {
    router.push(`/catalog/${asset.id}`);
  }

  return (
    <section className="min-w-0 space-y-4">
      <div className="space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          {browseMode === "slides" ? (
            <CatalogSearchInput
              value={query}
              onChange={setQuery}
              onApplyFilter={handleSuggestionFilter}
              disabled={initialLoading && !assets.length}
            />
          ) : (
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-10 rounded-lg bg-surface pl-9"
                placeholder="Search catalogs by client, industry, domain..."
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {browseMode === "slides" && (
              <Button
                variant="outline"
                onClick={() => setFilterOpen(!filterOpen)}
                className={cn(filterCount > 0 && "border-foreground")}
              >
                <Filter className="h-4 w-4" />
                Filters
                {filterCount > 0 && (
                  <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-[10px] font-bold text-background">
                    {filterCount}
                  </span>
                )}
              </Button>
            )}
            <Button variant="outline" onClick={handleRefresh} disabled={loading || loadingMore}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refresh
            </Button>
            <ToggleGroup>
              <ToggleGroupItem
                title="Slides"
                pressed={browseMode === "slides"}
                onClick={() => setBrowseMode("slides")}
              >
                Slides
              </ToggleGroupItem>
              <ToggleGroupItem
                title="Decks"
                pressed={browseMode === "decks"}
                onClick={() => setBrowseMode("decks")}
              >
                Decks
              </ToggleGroupItem>
              <ToggleGroupItem
                title="Documents"
                pressed={browseMode === "documents"}
                onClick={() => setBrowseMode("documents")}
              >
                Documents
              </ToggleGroupItem>
            </ToggleGroup>

            <ToggleGroup
              className={cn(browseMode === "decks" && "invisible pointer-events-none")}
              aria-hidden={browseMode === "decks"}
            >
              <ToggleGroupItem
                title="Gallery view"
                size="icon"
                pressed={viewMode === "gallery"}
                disabled={browseMode === "decks"}
                onClick={() => setViewMode("gallery")}
              >
                <LayoutGrid className="h-4 w-4" strokeWidth={2} />
              </ToggleGroupItem>
              <ToggleGroupItem
                title="Compact view"
                size="icon"
                pressed={viewMode === "compact"}
                disabled={browseMode === "decks"}
                onClick={() => setViewMode("compact")}
              >
                <List className="h-4 w-4" strokeWidth={2} />
              </ToggleGroupItem>
            </ToggleGroup>

            <GallerySizeControl
              value={gallerySize}
              onChange={handleGallerySizeChange}
              className={cn(!showGallerySizeControl && "invisible pointer-events-none")}
              aria-hidden={!showGallerySizeControl}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            {browseMode === "decks"
              ? `${catalogs.length} uploaded catalog${catalogs.length === 1 ? "" : "s"}`
              : browseMode === "documents"
                ? docsLoading
                  ? "Loading documents..."
                  : (() => {
                      const fileCount = new Set(knowledgeAssets.map(a => a.sourceFileId)).size;
                      return `${fileCount} document${fileCount === 1 ? "" : "s"}`;
                    })()

                : initialLoading && !assets.length
                  ? "Searching catalog..."
                  : `${slideTotal} slide asset${slideTotal === 1 ? "" : "s"}${
                      assets.length < slideTotal ? ` · showing ${assets.length}` : ""
                    }`}
          </span>
          {message ? (
            <span className="inline-flex items-center gap-2">
              {!online ? <Badge tone="amber">Offline</Badge> : null}
              {message}
            </span>
          ) : null}
        </div>
      </div>

      {browseMode === "slides" && filterCount > 0 && !filterOpen && (
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(activeFilters).map(([key, val]) => {
            if (key === "approvalStatus" && val) {
              return (
                <span key="status" className="inline-flex items-center gap-1 rounded-full border border-foreground/20 bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                  Status: {val as string}
                  <button type="button" onClick={() => setActiveFilters({ ...activeFilters, approvalStatus: "" })} className="ml-0.5 hover:text-foreground/70">&times;</button>
                </span>
              );
            }
            if (key === "needsReview" && val != null) {
              return (
                <span key="review" className="inline-flex items-center gap-1 rounded-full border border-foreground/20 bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                  Needs review
                  <button type="button" onClick={() => setActiveFilters({ ...activeFilters, needsReview: null })} className="ml-0.5 hover:text-foreground/70">&times;</button>
                </span>
              );
            }
            if (Array.isArray(val)) {
              return (val as string[]).map((v) => (
                <span key={`${key}-${v}`} className="inline-flex items-center gap-1 rounded-full border border-foreground/20 bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                  {v}
                  <button type="button" onClick={() => removeFilter(key as keyof ActiveFilters, v)} className="ml-0.5 hover:text-foreground/70">&times;</button>
                </span>
              ));
            }
            return null;
          })}
          <button
            type="button"
            onClick={() => setActiveFilters(EMPTY_FILTERS)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="flex min-h-0">
        {browseMode === "slides" && facets && (
          <FilterPanel
            open={filterOpen}
            facets={facets}
            filters={activeFilters}
            resultCount={slideTotal}
            onChange={setActiveFilters}
            onClose={() => setFilterOpen(false)}
          />
        )}
        <div className={`min-w-0 flex-1 space-y-4 ${filterOpen ? "pl-4" : ""}`}>

      {browseMode === "decks" && catalogs.length ? (
        <div className={cn(galleryGridClass(gallerySize), "items-stretch")}>
          {catalogs.map((catalog) => (
            <DeckCatalogCard key={catalog.id} catalog={catalog} gallerySize={gallerySize} />
          ))}
        </div>
      ) : null}

      {browseMode === "decks" && !catalogs.length && !decksLoading ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
          <Layers3 className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-3 text-sm font-semibold">No uploaded catalogs found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload a PPTX deck or adjust your search filters.
          </p>
        </div>
      ) : null}

      {browseMode === "documents" && !docsLoading && knowledgeAssets.length > 0 ? (
        <div className={galleryGridClass(gallerySize)}>
          {(() => {
            const grouped = new Map<string, KnowledgeAsset[]>();
            for (const asset of knowledgeAssets) {
              if (!grouped.has(asset.sourceFileId)) grouped.set(asset.sourceFileId, []);
              grouped.get(asset.sourceFileId)!.push(asset);
            }
            return Array.from(grouped.entries()).map(([fileId, fileAssets]) => {
              const first = fileAssets[0];
              return (
                <KnowledgeAssetCard
                  key={fileId}
                  asset={first}
                  sheetCount={fileAssets.length}
                  totalRows={fileAssets.reduce((sum, a) => sum + (a.rowCount ?? 0), 0)}
                  onClick={() => router.push(`/catalog/doc/file/${first.sourceFileId}`)}
                />
              );
            });
          })()}
        </div>
      ) : null}

      {browseMode === "documents" && !docsLoading && !knowledgeAssets.length ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-3 text-sm font-semibold">No knowledge assets found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {debouncedQuery.trim()
              ? "Try a different search term or clear your filters."
              : "Upload an Excel, PDF, or DOCX file to start building your practice knowledge base."}
          </p>
        </div>
      ) : null}

      {browseMode === "documents" && docsLoading ? (
        <SlideGallerySkeleton gallerySize={gallerySize} count={12} />
      ) : null}

      {browseMode === "slides" && initialLoading ? (
        <SlideGallerySkeleton gallerySize={gallerySize} count={SLIDES_PAGE_SIZE} />
      ) : null}

      {browseMode === "slides" && !initialLoading && assets.length > 0 && viewMode === "gallery" ? (
        <>
          <div className={galleryGridClass(gallerySize)}>
            {assets.map((asset) => (
              <SlideCard
                key={asset.id}
                asset={asset}
                dense={slideCardUsesDense(gallerySize)}
                compact={slideCardIsCompact(gallerySize)}
                selected={basket.isSelected(asset.id)}
                onAdd={basket.toggle}
              />
            ))}
          </div>
          {hasMoreSlides ? (
            <div ref={loadMoreRef} className="flex justify-center py-6">
              {loadingMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <span className="text-xs text-muted-foreground">Scroll for more slides</span>
              )}
            </div>
          ) : null}
        </>
      ) : null}

      {browseMode === "slides" && !initialLoading && assets.length > 0 && viewMode === "compact" ? (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
            <div className="hidden grid-cols-[128px_minmax(0,1.1fr)_minmax(120px,0.45fr)_minmax(116px,0.4fr)_40px] gap-3 border-b border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground sm:grid">
              <span>Preview</span>
              <span>Slide</span>
              <span>Client</span>
              <span>Status</span>
              <span className="sr-only">Add</span>
            </div>
            <div className="divide-y divide-border">
              {assets.map((asset) => (
                <CatalogAssetRow
                  key={asset.id}
                  asset={asset}
                  selected={basket.isSelected(asset.id)}
                  onAdd={basket.toggle}
                  onOpen={openAsset}
                />
              ))}
            </div>
          </div>
          {hasMoreSlides ? (
            <div ref={loadMoreRef} className="flex justify-center py-6">
              {loadingMore ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <span className="text-xs text-muted-foreground">Scroll for more slides</span>
              )}
            </div>
          ) : null}
        </>
      ) : null}

      {browseMode === "slides" && !initialLoading && !assets.length ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
          <h2 className="text-sm font-semibold">No catalog assets found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {query.trim() || countActiveFilters(activeFilters) > 0
              ? "Try a different search term or clear your filters."
              : "Upload a PPTX deck, then refresh this page to see one catalog record per slide."}
          </p>
        </div>
      ) : null}
        </div>
      </div>
    </section>
  );
}

function CatalogAssetRow({
  asset,
  selected,
  onAdd,
  onOpen
}: {
  asset: SlideAsset;
  selected: boolean;
  onAdd: (asset: SlideAsset) => void;
  onOpen: (asset: SlideAsset) => void;
}) {
  const displayLabel = assetDisplayLabel(asset);
  const subtitle = assetSubtitleLabel(asset);
  const clientName = asset.sourceDeckClientName || "Client pending";

  return (
    <div
      role="link"
      tabIndex={0}
      className="group grid min-h-[78px] cursor-pointer grid-cols-[96px_minmax(0,1fr)_36px] gap-3 p-2.5 outline-none transition hover:bg-muted focus-visible:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:grid-cols-[128px_minmax(0,1.1fr)_minmax(120px,0.45fr)_minmax(116px,0.4fr)_40px] sm:items-center sm:px-3"
      onClick={() => onOpen(asset)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(asset);
        }
      }}
      aria-label={`Open ${displayLabel}`}
    >
      <SlideThumbnail asset={asset} className="rounded-md shadow-control" />
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground sm:hidden">
          <span className="truncate">{clientName}</span>
          <span>/</span>
          <span>Slide {asset.slideNumber}</span>
        </div>
        <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold leading-5 text-foreground sm:mt-0">
          {displayLabel}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="hidden min-w-0 text-sm text-muted-foreground sm:block">
        <div className="truncate">{clientName}</div>
        <div className="mt-1 text-xs">Source slide {asset.slideNumber}</div>
      </div>
      <div className="hidden sm:block">
        <ApprovalBadge status={asset.approvalStatus} />
      </div>
      <button
        type="button"
        title={selected ? "Remove from basket" : "Add to basket"}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-panel transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          selected
            ? "border-accent bg-accent text-accent-foreground"
            : "border-border bg-surface text-foreground hover:bg-muted"
        )}
        onClick={(event) => {
          event.stopPropagation();
          onAdd(asset);
        }}
        onKeyDown={(event) => event.stopPropagation()}
        aria-label={selected ? `Remove ${displayLabel} from basket` : `Add ${displayLabel} to basket`}
      >
        {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
    </div>
  );
}
