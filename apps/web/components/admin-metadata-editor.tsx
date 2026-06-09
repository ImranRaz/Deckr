"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, FileSpreadsheet, HelpCircle, Layers3, Loader2, Search, Tags, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AdminContextBar } from "@/components/admin/admin-context-bar";
import { DeckStackedThumbnails } from "@/components/deck-catalog-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ComboboxField, TagInputField } from "@/components/ui/combobox-field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  adminUrlsEqual,
  buildAdminUrl,
  parseAdminUrl,
  type AdminSlideFilter,
  type AdminUrlState
} from "@/lib/admin-url";
import { KnowledgeAssetEditor } from "@/components/knowledge-asset-editor";
import {
  deleteSourceDeck,
  fetchAssetFacets,
  fetchAssets,
  fetchKnowledgeAssets,
  fetchUploadHistory,
  mediaUrl,
  updateAssetMetadata,
  updateSourceDeckMetadata
} from "@/lib/api";
import type { ApprovalStatus, AssetFacets, EditabilityScore, KnowledgeAsset, SlideAsset, UploadHistory } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

type SlideFormState = {
  title: string;
  summary: string;
  taxonomyCategory: string;
  slideType: string;
  solutionPlanLayer: string;
  sectionContext: string;
  confidenceScore: string;
  classificationReason: string;
  needsReview: boolean;
  hiddenFromGallery: boolean;
  approvalStatus: ApprovalStatus;
  editabilityScore: EditabilityScore;
  tags: string;
};

type DeckFormState = {
  name: string;
  clientName: string;
  deckContentType: string;
  industry: string;
  domain: string;
  platform: string;
  proposalArchetype: string;
  offering: string;
  implementationContext: string;
  reusableEvidenceType: string;
  confidentiality: string;
  approvalStatus: ApprovalStatus;
};

type ContentItem = {
  deckId: string;
  sourceFileId?: string;
  name: string;
  deckName?: string | null;
  clientName?: string | null;
  deckContentType?: string | null;
  industry?: string | null;
  domain?: string | null;
  platform?: string | null;
  proposalArchetype?: string | null;
  offering?: string | null;
  implementationContext?: string | null;
  reusableEvidenceType?: string | null;
  confidentiality?: string | null;
  approvalStatus?: ApprovalStatus | null;
  status?: string;
  slideCount: number;
  createdAt?: string;
};

const approvalStatuses: ApprovalStatus[] = ["Draft", "Approved", "Restricted", "Retired"];
const editabilityScores: EditabilityScore[] = ["High", "Medium", "Low", "Static"];
const slideTypes = ["Title slide", "Agenda", "Section opener", "Content slide", "Closing"];
const solutionPlanLayers = [
  "Vision",
  "Capabilities and Benefits",
  "Business & Solution Architectures",
  "Solution Components and Scope",
  "Effort Estimates and Assumptions",
  "Methodology and Tools",
  "Delivery Approach and Schedule",
  "Governance, Roles and Responsibilities",
  "Resource Plan",
  "Price and Commercial Offer"
];
const deckContentTypes = [
  "Past client proposal deck",
  "Brand guidelines deck",
  "Case study deck",
  "Qualifications / quals deck",
  "Template / proposal shell deck",
  "Credentials or capabilities deck",
  "Other reusable source material"
];
const reusableEvidenceTypes = [
  "Proposal response",
  "Case study",
  "Qualification",
  "Proof point",
  "Credential",
  "Brand guidance",
  "Template"
];
const confidentialityLevels = ["Internal", "Client confidential", "Restricted", "Public approved"];

const slideFilterOptions: { id: AdminSlideFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs_review", label: "Needs review" },
  { id: "draft", label: "Draft" },
  { id: "approved", label: "Approved" }
];

function toSlideForm(asset: SlideAsset): SlideFormState {
  return {
    title: asset.title,
    summary: asset.summary,
    taxonomyCategory: asset.taxonomyCategory ?? "",
    slideType: asset.slideType ?? "",
    solutionPlanLayer: asset.solutionPlanLayer ?? "",
    sectionContext: asset.sectionContext ?? "",
    confidenceScore: asset.confidenceScore == null ? "" : String(asset.confidenceScore),
    classificationReason: asset.classificationReason ?? "",
    needsReview: asset.needsReview,
    hiddenFromGallery: asset.hiddenFromGallery ?? false,
    approvalStatus: asset.approvalStatus,
    editabilityScore: asset.editabilityScore,
    tags: (asset.tags ?? []).join(", ")
  };
}

function toDeckForm(content: ContentItem): DeckFormState {
  return {
    name: content.deckName ?? content.name,
    clientName: content.clientName ?? "",
    deckContentType: content.deckContentType ?? "Past client proposal deck",
    industry: content.industry ?? "",
    domain: content.domain ?? "",
    platform: content.platform ?? "",
    proposalArchetype: content.proposalArchetype ?? "",
    offering: content.offering ?? "",
    implementationContext: content.implementationContext ?? "",
    reusableEvidenceType: content.reusableEvidenceType ?? "",
    confidentiality: content.confidentiality ?? "Internal",
    approvalStatus: content.approvalStatus ?? "Draft"
  };
}

function parseTags(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => {
      if (!tag) return false;
      const key = tag.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function deckLabel(content: ContentItem): string {
  if (content.clientName) return `${content.clientName} deck`;
  return content.deckName ?? content.name;
}

function slideLabel(asset: SlideAsset): string {
  return asset.taxonomyCategory ?? `Slide ${asset.slideNumber}`;
}

function statusTone(status: ApprovalStatus): "green" | "neutral" | "amber" | "red" {
  if (status === "Approved") return "green";
  if (status === "Restricted") return "amber";
  if (status === "Retired") return "red";
  return "neutral";
}

function slideNeedsAttention(asset: SlideAsset): boolean {
  return asset.needsReview && asset.approvalStatus !== "Approved";
}

function matchesSlideFilter(asset: SlideAsset, filter: AdminSlideFilter): boolean {
  if (filter === "needs_review") return slideNeedsAttention(asset);
  if (filter === "draft") return asset.approvalStatus === "Draft";
  if (filter === "approved") return asset.approvalStatus === "Approved";
  return true;
}

const adminContentWidth = "mx-auto w-full max-w-4xl";

function inheritedDeckRows(deckForm: DeckFormState | null): { label: string; value: string }[] {
  if (!deckForm) return [];
  return [
    { label: "Client", value: deckForm.clientName },
    { label: "Type", value: deckForm.deckContentType },
    { label: "Platform", value: deckForm.platform },
    { label: "Domain", value: deckForm.domain }
  ].filter((row) => row.value.trim());
}

function slideListBadges(asset: SlideAsset): { tone: "green" | "neutral" | "amber" | "blue" | "red"; label: string }[] {
  if (asset.hiddenFromGallery) {
    return [{ tone: "neutral", label: "Hidden" }];
  }
  if (asset.approvalStatus === "Approved" && !slideNeedsAttention(asset)) {
    return [{ tone: "green", label: "Approved" }];
  }
  const badges: { tone: "green" | "neutral" | "amber" | "blue" | "red"; label: string }[] = [];
  if (slideNeedsAttention(asset)) {
    badges.push({ tone: "amber", label: "Review" });
  }
  badges.push({ tone: statusTone(asset.approvalStatus), label: asset.approvalStatus });
  return badges;
}

function SelectField({
  label,
  value,
  options,
  onChange,
  tooltip
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  tooltip?: string;
}) {
  return (
    <label className="space-y-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
        {label}
        {tooltip && (
          <span className="group relative">
            <HelpCircle className="h-3 w-3 cursor-help text-muted-foreground/50" />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-52 -translate-x-1/2 rounded-md bg-foreground px-3 py-2 text-xs font-normal normal-case leading-relaxed text-background opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {tooltip}
            </span>
          </span>
        )}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm shadow-control outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-foreground/10"
      >
        <option value="">Unset</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function SlideMiniature({ asset, className }: { asset: SlideAsset; className?: string }) {
  const imageUrl = mediaUrl(asset.thumbnailPath);
  return (
    <div className={cn("aspect-[16/9] w-16 shrink-0 overflow-hidden rounded-md bg-white", className)}>
      {imageUrl ? (
        <img src={imageUrl} alt={slideLabel(asset)} className="h-full w-full object-contain" />
      ) : (
        <div className="h-full w-full bg-muted" />
      )}
    </div>
  );
}

function SlidePreviewPanel({ asset }: { asset: SlideAsset }) {
  const imageUrl = mediaUrl(asset.thumbnailPath);
  return (
    <div className="overflow-hidden rounded-md border border-border bg-white">
      <div className="flex items-center justify-between border-b border-border bg-background px-3 py-2">
        <div className="text-xs font-medium text-muted-foreground">Slide {asset.slideNumber}</div>
        <Badge tone={statusTone(asset.approvalStatus)}>{asset.approvalStatus}</Badge>
      </div>
      <div className="aspect-[16/9] bg-white">
        {imageUrl ? (
          <img src={imageUrl} alt={slideLabel(asset)} className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Preview pending</div>
        )}
      </div>
    </div>
  );
}

export function AdminMetadataEditor() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  type AdminTab = "decks" | "knowledge";
  const [adminTab, setAdminTab] = useState<AdminTab>("decks");
  const [knowledgeItems, setKnowledgeItems] = useState<KnowledgeAsset[]>([]);

  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [uploads, setUploads] = useState<UploadHistory[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [deckEditorOpen, setDeckEditorOpen] = useState(false);
  const [slideFilter, setSlideFilter] = useState<AdminSlideFilter>("all");
  const [slideForm, setSlideForm] = useState<SlideFormState | null>(null);
  const [deckForm, setDeckForm] = useState<DeckFormState | null>(null);
  const [contentQuery, setContentQuery] = useState("");
  const [slideQuery, setSlideQuery] = useState("");
  const [online, setOnline] = useState(false);
  const [message, setMessage] = useState("Loading uploaded content");
  const [busy, setBusy] = useState(false);
  const [facets, setFacets] = useState<AssetFacets>({
    taxonomyCategories: [], clients: [], industries: [], platforms: [],
    domains: [], archetypes: [], offerings: [], slideTypes: [], sectionContexts: [],
  });

  const slideRowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const slideListRef = useRef<HTMLDivElement>(null);
  const urlHydrated = useRef(false);
  const syncingFromUrl = useRef(false);
  const lastNavigatedUrl = useRef<string | null>(null);
  const replaceNextNav = useRef(false);

  const currentUrl = useMemo(() => {
    const query = searchParams.toString();
    return query ? `${pathname}?${query}` : pathname;
  }, [pathname, searchParams]);

  const applyAdminState = useCallback((state: AdminUrlState, options?: { replace?: boolean }) => {
    replaceNextNav.current = options?.replace ?? false;
    setSelectedDeckId(state.deckId);
    setSelectedId(state.slideId);
    setDeckEditorOpen(state.viewDeck && !state.slideId);
    setSlideFilter(state.filter);
    setSlideQuery("");
    if (!state.deckId) {
      setDeckEditorOpen(false);
      setSelectedId("");
    }
  }, []);

  async function refresh() {
    setBusy(true);
    try {
      const [assetResponse, uploadResponse, facetsResponse, knowledgeResponse] = await Promise.all([
        fetchAssets({ includeContent: true, includeHidden: true, limit: 250 }),
        fetchUploadHistory(),
        fetchAssetFacets(),
        fetchKnowledgeAssets({ includeHidden: true, limit: 250 }),
      ]);
      setAssets(assetResponse.items);
      setUploads(uploadResponse);
      setFacets(facetsResponse);
      setKnowledgeItems(knowledgeResponse.items);

      const deckIds = new Set(assetResponse.items.map((asset) => asset.sourceDeckId));
      if (selectedDeckId && !deckIds.has(selectedDeckId)) {
        applyAdminState({ deckId: "", slideId: "", viewDeck: false, filter: slideFilter }, { replace: true });
      }
      setOnline(true);
      setMessage(assetResponse.items.length || knowledgeResponse.items.length ? "Live content library" : "No uploaded content yet. Upload a file to start.");
    } catch {
      setAssets([]);
      setUploads([]);
      setKnowledgeItems([]);
      applyAdminState({ deckId: "", slideId: "", viewDeck: false, filter: "all" }, { replace: true });
      setOnline(false);
      setMessage("API unavailable. Start the backend to edit real metadata.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const contentItems = useMemo(() => {
    const fromUploads = uploads
      .filter((upload) => upload.sourceDeckId)
      .map((upload) => ({
        deckId: upload.sourceDeckId as string,
        sourceFileId: upload.sourceFileId,
        name: upload.originalName,
        deckName: upload.deckName,
        clientName: upload.clientName,
        deckContentType: upload.deckContentType,
        industry: upload.industry,
        domain: upload.domain,
        platform: upload.platform,
        proposalArchetype: upload.proposalArchetype,
        offering: upload.offering,
        implementationContext: upload.implementationContext,
        reusableEvidenceType: upload.reusableEvidenceType,
        confidentiality: upload.confidentiality,
        approvalStatus: upload.approvalStatus,
        status: upload.processingStatus,
        slideCount: upload.slideCount,
        createdAt: upload.createdAt
      }));

    const existingDeckIds = new Set(fromUploads.map((item) => item.deckId));
    const fromAssets = assets
      .filter((asset) => !existingDeckIds.has(asset.sourceDeckId))
      .reduce<ContentItem[]>((items, asset) => {
        const existing = items.find((item) => item.deckId === asset.sourceDeckId);
        if (existing) {
          existing.slideCount += 1;
          return items;
        }
        items.push({
          deckId: asset.sourceDeckId,
          name: asset.sourceDeckName ?? "Uploaded deck",
          deckName: asset.sourceDeckName,
          clientName: asset.sourceDeckClientName,
          proposalArchetype: asset.proposalArchetype,
          domain: asset.domain,
          platform: asset.platform,
          slideCount: 1
        });
        return items;
      }, []);

    return [...fromUploads, ...fromAssets];
  }, [assets, uploads]);

  const filteredContent = useMemo(() => {
    const normalized = contentQuery.trim().toLowerCase();
    if (!normalized) return contentItems;
    return contentItems.filter((item) =>
      [
        item.name,
        item.deckName,
        item.clientName,
        item.deckContentType,
        item.industry,
        item.domain,
        item.platform,
        item.reusableEvidenceType
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [contentItems, contentQuery]);

  const selectedContent = useMemo(
    () => contentItems.find((item) => item.deckId === selectedDeckId),
    [contentItems, selectedDeckId]
  );

  const deckSlides = useMemo(() => {
    return assets
      .filter((asset) => asset.sourceDeckId === selectedDeckId)
      .sort((a, b) => a.slideNumber - b.slideNumber);
  }, [assets, selectedDeckId]);

  const filteredSlides = useMemo(() => {
    let slides = deckSlides.filter((asset) => matchesSlideFilter(asset, slideFilter));
    const normalized = slideQuery.trim().toLowerCase();
    if (!normalized) return slides;
    return slides.filter((asset) =>
      `${asset.slideNumber} ${asset.title} ${asset.summary} ${asset.taxonomyCategory} ${asset.slideType} ${asset.solutionPlanLayer} ${asset.sectionContext} ${asset.tags.join(" ")}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [deckSlides, slideQuery, slideFilter]);

  const selectedAsset = useMemo(
    () => deckSlides.find((asset) => asset.id === selectedId),
    [deckSlides, selectedId]
  );

  const selectedSlideIndex = useMemo(
    () => deckSlides.findIndex((asset) => asset.id === selectedId),
    [deckSlides, selectedId]
  );

  const reviewedCount = useMemo(
    () => deckSlides.filter((asset) => asset.approvalStatus === "Approved").length,
    [deckSlides]
  );

  const needsAttentionCount = useMemo(
    () => deckSlides.filter((asset) => slideNeedsAttention(asset)).length,
    [deckSlides]
  );

  const deckPreviewThumbnails = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const asset of assets) {
      if (!asset.thumbnailPath) continue;
      const paths = map.get(asset.sourceDeckId) ?? [];
      if (paths.length < 3) {
        paths.push(asset.thumbnailPath);
        map.set(asset.sourceDeckId, paths);
      }
    }
    return map;
  }, [assets]);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const asset of assets) {
      if (asset.tags) {
        for (const tag of asset.tags) {
          if (tag.trim()) tagSet.add(tag.trim());
        }
      }
    }
    return Array.from(tagSet).sort();
  }, [assets]);

  const navDepth = useMemo(() => {
    if (!selectedDeckId) return 0;
    if (selectedId || deckEditorOpen) return 2;
    return 1;
  }, [selectedDeckId, selectedId, deckEditorOpen]);

  const nextSlide = useMemo(() => {
    if (selectedSlideIndex < 0 || selectedSlideIndex >= deckSlides.length - 1) return null;
    return deckSlides[selectedSlideIndex + 1];
  }, [deckSlides, selectedSlideIndex]);

  const editorMode = useMemo((): "slide" | "deck" | "overview" => {
    if (selectedAsset && slideForm) return "slide";
    if (deckEditorOpen && deckForm && selectedContent) return "deck";
    return "overview";
  }, [selectedAsset, slideForm, deckEditorOpen, deckForm, selectedContent]);

  // Hydrate selection from URL on first data load
  useEffect(() => {
    if (urlHydrated.current || !contentItems.length) return;
    const parsed = parseAdminUrl(searchParams);
    urlHydrated.current = true;
    syncingFromUrl.current = true;

    if (parsed.deckId && contentItems.some((item) => item.deckId === parsed.deckId)) {
      setSelectedDeckId(parsed.deckId);
      setSlideFilter(parsed.filter);
      const slides = assets.filter((a) => a.sourceDeckId === parsed.deckId);
      if (parsed.slideId && slides.some((s) => s.id === parsed.slideId)) {
        setSelectedId(parsed.slideId);
        setDeckEditorOpen(false);
      } else if (parsed.viewDeck) {
        setSelectedId("");
        setDeckEditorOpen(true);
      } else {
        setSelectedId("");
        setDeckEditorOpen(false);
      }
    }

    syncingFromUrl.current = false;
  }, [contentItems, assets, searchParams]);

  // Browser back/forward: apply URL when it changes without our push
  useEffect(() => {
    if (!urlHydrated.current) return;
    if (lastNavigatedUrl.current && adminUrlsEqual(lastNavigatedUrl.current, currentUrl)) {
      lastNavigatedUrl.current = null;
      return;
    }

    const parsed = parseAdminUrl(searchParams);
    syncingFromUrl.current = true;

    if (!parsed.deckId) {
      setSelectedDeckId("");
      setSelectedId("");
      setDeckEditorOpen(false);
      setSlideFilter(parsed.filter);
    } else if (contentItems.some((item) => item.deckId === parsed.deckId)) {
      setSelectedDeckId(parsed.deckId);
      setSlideFilter(parsed.filter);
      const slides = assets.filter((a) => a.sourceDeckId === parsed.deckId);
      if (parsed.slideId && slides.some((s) => s.id === parsed.slideId)) {
        setSelectedId(parsed.slideId);
        setDeckEditorOpen(false);
      } else if (parsed.viewDeck) {
        setSelectedId("");
        setDeckEditorOpen(true);
      } else {
        setSelectedId("");
        setDeckEditorOpen(false);
      }
    }

    syncingFromUrl.current = false;
  }, [currentUrl, searchParams, contentItems, assets]);

  // Push URL when local selection changes (user actions)
  useEffect(() => {
    if (!urlHydrated.current || syncingFromUrl.current) return;

    const next = buildAdminUrl({
      deckId: selectedDeckId,
      slideId: selectedId,
      viewDeck: deckEditorOpen,
      filter: slideFilter
    });

    if (!adminUrlsEqual(next, currentUrl)) {
      lastNavigatedUrl.current = next;
      if (replaceNextNav.current) {
        replaceNextNav.current = false;
        router.replace(next, { scroll: false });
      } else {
        router.push(next, { scroll: false });
      }
    }
  }, [selectedDeckId, selectedId, deckEditorOpen, slideFilter, currentUrl, router]);

  useEffect(() => {
    if (!deckSlides.length) {
      setSelectedId("");
      return;
    }
    if (selectedId && !deckSlides.some((asset) => asset.id === selectedId)) {
      setSelectedId("");
    }
  }, [deckSlides, selectedId]);

  useEffect(() => {
    setDeckForm(selectedContent ? toDeckForm(selectedContent) : null);
  }, [selectedContent]);

  useEffect(() => {
    setSlideForm(selectedAsset ? toSlideForm(selectedAsset) : null);
  }, [selectedAsset]);

  useEffect(() => {
    if (!selectedId) return;
    const node = slideRowRefs.current.get(selectedId);
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId, filteredSlides]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!selectedAsset) return;
      if (event.key === "ArrowLeft" || event.key === "k") {
        event.preventDefault();
        goToAdjacentSlide(-1);
      }
      if (event.key === "ArrowRight" || event.key === "j") {
        event.preventDefault();
        goToAdjacentSlide(1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAsset, selectedSlideIndex, deckSlides]);

  function updateSlideForm<K extends keyof SlideFormState>(key: K, value: SlideFormState[K]) {
    setSlideForm((current) => {
      if (!current) return current;
      const next = { ...current, [key]: value };
      if (key === "approvalStatus" && value === "Approved") {
        next.needsReview = false;
      }
      return next;
    });
  }

  function updateDeckForm<K extends keyof DeckFormState>(key: K, value: DeckFormState[K]) {
    setDeckForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function selectDeck(deckId: string) {
    if (deckId === selectedDeckId) {
      slideListRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    applyAdminState({ deckId, slideId: "", viewDeck: false, filter: slideFilter });
  }

  function clearSelection() {
    applyAdminState({ deckId: "", slideId: "", viewDeck: false, filter: "all" });
  }

  function openDeckOverview() {
    if (!selectedDeckId) return;
    applyAdminState({ deckId: selectedDeckId, slideId: "", viewDeck: false, filter: slideFilter });
  }

  function openDeckDefaults() {
    if (!selectedDeckId) return;
    applyAdminState({ deckId: selectedDeckId, slideId: "", viewDeck: true, filter: slideFilter });
  }

  function selectSlide(slideId: string) {
    if (!selectedDeckId) return;
    applyAdminState({ deckId: selectedDeckId, slideId, viewDeck: false, filter: slideFilter });
  }

  function setFilter(filter: AdminSlideFilter) {
    if (!selectedDeckId) {
      setSlideFilter(filter);
      return;
    }
    applyAdminState({
      deckId: selectedDeckId,
      slideId: selectedId,
      viewDeck: deckEditorOpen,
      filter
    });
  }

  function goToAdjacentSlide(direction: -1 | 1) {
    if (selectedSlideIndex < 0) return;
    const next = deckSlides[selectedSlideIndex + direction];
    if (next) selectSlide(next.id);
  }

  function jumpToNextReview() {
    if (!deckSlides.length) return;
    const start = selectedSlideIndex >= 0 ? selectedSlideIndex + 1 : 0;
    for (let index = start; index < deckSlides.length; index += 1) {
      if (slideNeedsAttention(deckSlides[index])) {
        selectSlide(deckSlides[index].id);
        return;
      }
    }
    for (let index = 0; index < start; index += 1) {
      if (slideNeedsAttention(deckSlides[index])) {
        selectSlide(deckSlides[index].id);
        return;
      }
    }
  }

  function goBackOneLevel() {
    if (selectedId || deckEditorOpen) {
      openDeckOverview();
      return;
    }
    if (selectedDeckId) {
      clearSelection();
    }
  }

  async function saveDeck() {
    if (!deckForm || !selectedContent) return;
    const previousApprovalStatus = selectedContent.approvalStatus ?? "Draft";
    setBusy(true);
    try {
      await updateSourceDeckMetadata(selectedContent.deckId, {
        name: deckForm.name,
        clientName: deckForm.clientName,
        deckContentType: deckForm.deckContentType,
        industry: deckForm.industry,
        domain: deckForm.domain,
        platform: deckForm.platform,
        proposalArchetype: deckForm.proposalArchetype,
        offering: deckForm.offering,
        implementationContext: deckForm.implementationContext,
        reusableEvidenceType: deckForm.reusableEvidenceType,
        confidentiality: deckForm.confidentiality,
        approvalStatus: deckForm.approvalStatus
      });
      if (deckForm.approvalStatus !== previousApprovalStatus) {
        toast.success(`Deck saved. ${deckForm.approvalStatus} applied to all ${deckSlides.length} slides.`);
      } else {
        toast.success("Deck defaults saved");
      }
      await refresh();
    } catch {
      toast.error("Deck metadata save failed. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  async function setHiddenFromGallery(hidden: boolean) {
    if (!selectedAsset) return;
    setBusy(true);
    try {
      const updated = await updateAssetMetadata(selectedAsset.id, { hiddenFromGallery: hidden });
      setAssets((current) => current.map((asset) => (asset.id === updated.id ? updated : asset)));
      setSlideForm((current) => (current ? { ...current, hiddenFromGallery: hidden } : current));
      setMessage(hidden ? "Slide hidden from gallery" : "Slide visible in gallery again");
    } catch {
      setMessage("Could not update gallery visibility. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  async function saveSlide() {
    if (!slideForm || !selectedAsset) return;
    setBusy(true);
    try {
      const updated = await updateAssetMetadata(selectedAsset.id, {
        title: slideForm.title,
        summary: slideForm.summary,
        taxonomyCategory: slideForm.taxonomyCategory,
        slideType: slideForm.slideType,
        solutionPlanLayer: slideForm.solutionPlanLayer,
        sectionContext: slideForm.sectionContext,
        confidenceScore: slideForm.confidenceScore ? Number(slideForm.confidenceScore) : undefined,
        classificationReason: slideForm.classificationReason,
        needsReview: slideForm.approvalStatus === "Approved" ? false : slideForm.needsReview,
        hiddenFromGallery: slideForm.hiddenFromGallery,
        approvalStatus: slideForm.approvalStatus,
        editabilityScore: slideForm.editabilityScore,
        tags: parseTags(slideForm.tags)
      });
      setAssets((current) => current.map((asset) => (asset.id === updated.id ? updated : asset)));
      toast.success("Slide metadata saved");
    } catch {
      toast.error("Slide metadata save failed. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteContent(content: ContentItem) {
    const confirmed = window.confirm(
      `Delete ${deckLabel(content)} and its ${content.slideCount} extracted slide assets? This cannot be undone.`
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      await deleteSourceDeck(content.deckId);
      if (selectedDeckId === content.deckId) {
        applyAdminState({ deckId: "", slideId: "", viewDeck: false, filter: slideFilter }, { replace: true });
      }
      setMessage("Uploaded deck deleted");
      await refresh();
    } catch {
      setMessage("Deck deletion failed. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden border-y border-border bg-background">
      {/* Tab toggle - always visible above panels */}
      <div className={cn("flex items-center gap-4 border-b border-border px-4 py-3 sm:px-6", adminContentWidth)}>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Uploaded content</h2>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{message}</p>
        </div>
        <ToggleGroup>
          <ToggleGroupItem pressed={adminTab === "decks"} onClick={() => { setAdminTab("decks"); clearSelection(); }}>
            Decks ({filteredContent.length})
          </ToggleGroupItem>
          <ToggleGroupItem pressed={adminTab === "knowledge"} onClick={() => { setAdminTab("knowledge"); clearSelection(); }}>
            Knowledge Assets ({knowledgeItems.length})
          </ToggleGroupItem>
        </ToggleGroup>
        <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
      </div>

      <div className="relative min-h-[calc(100dvh-11.5rem)] overflow-hidden">
        {navDepth === 2 ? (
          <button
            type="button"
            className="absolute inset-0 z-10 bg-foreground/10 transition-opacity duration-300"
            onClick={goBackOneLevel}
            aria-label="Go back"
          />
        ) : null}

        {/* Panel 0: Deck library */}
        <aside
          className={cn(
            "absolute inset-y-0 inset-x-0 z-0 flex flex-col bg-background transition-all duration-300 ease-out",
            navDepth === 0 && adminTab === "decks" && "translate-x-0 opacity-100",
            (navDepth >= 1 || adminTab === "knowledge") && "pointer-events-none -translate-x-full opacity-0"
          )}
        >
          <div className={cn("flex h-full min-h-0 flex-col p-4 sm:px-6", adminContentWidth)}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={contentQuery}
              onChange={(event) => setContentQuery(event.target.value)}
              className="pl-9"
              placeholder="Find deck"
            />
          </div>
          <div className="deckr-scrollbar mt-4 min-h-0 flex-1 overflow-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredContent.map((content) => {
                const previewPaths = deckPreviewThumbnails.get(content.deckId) ?? [];
                return (
                  <div
                    key={content.deckId}
                    className="overflow-hidden rounded-xl border border-border bg-surface transition hover:border-foreground/25 hover:shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => selectDeck(content.deckId)}
                      className="flex w-full flex-col text-left"
                    >
                      <div className="p-3 pb-0">
                        <DeckStackedThumbnails
                          paths={previewPaths}
                          slideCount={content.slideCount}
                          gallerySize="medium"
                        />
                      </div>
                      <div className="p-3 pt-2">
                        <div className="truncate text-sm font-semibold">{deckLabel(content)}</div>
                        <div className="mt-0.5 truncate text-xs text-muted-foreground">{content.name}</div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <Badge tone="blue">
                            <Layers3 className="mr-1 inline h-3 w-3" />
                            {content.slideCount} slides
                          </Badge>
                          {content.approvalStatus ? (
                            <Badge tone={statusTone(content.approvalStatus)}>{content.approvalStatus}</Badge>
                          ) : null}
                        </div>
                        {content.createdAt ? (
                          <div className="mt-1 text-xs text-muted-foreground">{formatDate(content.createdAt)}</div>
                        ) : null}
                      </div>
                    </button>
                    <div className="flex justify-end border-t border-border px-2 py-1">
                      <button
                        type="button"
                        onClick={() => void deleteContent(content)}
                        disabled={busy}
                        className="flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Delete ${deckLabel(content)}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {!filteredContent.length ? (
                <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm leading-6 text-muted-foreground sm:col-span-2">
                  No uploaded decks to edit yet. Upload a PPTX deck first.
                </div>
              ) : null}
            </div>
          </div>
          </div>
        </aside>

        {/* Knowledge Asset Editor (replaces Panel 0 when knowledge tab active) */}
        {adminTab === "knowledge" && navDepth === 0 && (
          <div className="absolute inset-0 z-0 bg-background">
            <KnowledgeAssetEditor />
          </div>
        )}

        {/* Panel 1: Slide navigator */}
        {selectedContent ? (
          <section
            className={cn(
              "absolute inset-y-0 z-20 flex flex-col bg-background transition-all duration-300 ease-out",
              navDepth === 1 && "inset-x-0 w-full",
              navDepth === 2 && "left-0 w-[min(300px,34%)] max-w-xs border-r border-border px-4 pb-4 pt-3 shadow-lg",
              navDepth === 0 && "pointer-events-none translate-x-full opacity-0"
            )}
          >
            <div className={cn("flex min-h-0 flex-1 flex-col", navDepth === 1 && cn(adminContentWidth, "p-4 sm:px-6"))}>
            {navDepth === 1 ? (
              <nav
                className="mb-3 flex flex-wrap items-center gap-1.5 border-b border-border pb-3 text-sm"
                aria-label="Deck location"
              >
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-muted-foreground transition hover:text-foreground"
                >
                  Uploaded content
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" aria-hidden />
                <span className="font-semibold">{deckLabel(selectedContent)}</span>
              </nav>
            ) : null}

            <div className="flex items-center gap-2 border-b border-border pb-3">
              {navDepth === 2 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={goBackOneLevel}
                  aria-label="Back to slide list"
                  title="Back to slide list"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Layers3 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <h2 className="truncate text-sm font-semibold">{deckLabel(selectedContent)}</h2>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {deckSlides.length} slides · {reviewedCount} approved
                  {needsAttentionCount > 0 ? ` · ${needsAttentionCount} need review` : ""}
                </p>
              </div>
              {navDepth === 2 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={openDeckOverview}
                  aria-label="Close slide editor"
                  title="Close slide editor"
                >
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>

            <ToggleGroup className="mt-3 h-auto w-full flex-wrap gap-1 rounded-xl p-1">
              {slideFilterOptions.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  pressed={slideFilter === option.id}
                  className="px-2.5 py-1 text-[11px]"
                  onClick={() => setFilter(option.id)}
                >
                  {option.id === "needs_review" && needsAttentionCount > 0
                    ? `${option.label} (${needsAttentionCount})`
                    : option.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>

            <button
              type="button"
              onClick={openDeckDefaults}
              className={cn(
                "mt-3 w-full rounded-lg border border-border p-3 text-left transition",
                deckEditorOpen && !selectedId
                  ? "bg-muted"
                  : "bg-surface hover:bg-muted/40"
              )}
            >
              <div className="text-xs font-medium text-muted-foreground">Deck defaults</div>
              <div className="mt-0.5 text-sm font-semibold">Shared metadata for all slides</div>
              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                {deckForm?.deckContentType || "Content type pending"} · {deckForm?.approvalStatus ?? "Draft"}
              </p>
            </button>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={slideQuery}
                onChange={(event) => setSlideQuery(event.target.value)}
                className="pl-9"
                placeholder="Find slide in this deck"
              />
            </div>

            <div
              ref={slideListRef}
              className={cn(
                "deckr-scrollbar mt-3 min-h-0 flex-1 overflow-auto pr-1",
                navDepth === 1 ? "grid gap-2 sm:grid-cols-2" : "space-y-2"
              )}
            >
              {filteredSlides.map((asset) => {
                const isActive = selectedAsset?.id === asset.id;
                return (
                  <button
                    key={asset.id}
                    ref={(node) => {
                      if (node) slideRowRefs.current.set(asset.id, node);
                      else slideRowRefs.current.delete(asset.id);
                    }}
                    type="button"
                    onClick={() => selectSlide(asset.id)}
                    className={cn(
                      "flex w-full gap-2 rounded-lg border border-border p-2 text-left transition",
                      asset.hiddenFromGallery && "opacity-60",
                      isActive ? "bg-muted" : "bg-surface hover:bg-muted/40"
                    )}
                  >
                    <SlideMiniature asset={asset} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-muted-foreground">Slide {asset.slideNumber}</div>
                      <div className="mt-0.5 line-clamp-2 text-xs font-semibold leading-4">{slideLabel(asset)}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {slideListBadges(asset).map((badge) => (
                          <Badge key={badge.label} tone={badge.tone} size="sm">
                            {badge.label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
              {!filteredSlides.length ? (
                <div className="rounded-lg border border-dashed border-border bg-surface p-3 text-xs leading-5 text-muted-foreground">
                  No slides match this filter.
                </div>
              ) : null}
            </div>
            </div>
          </section>
        ) : null}

        {/* Panel 2: Editor */}
        {selectedContent && navDepth === 2 ? (
          <section className="deckr-scrollbar absolute inset-y-0 right-0 z-30 w-full overflow-auto border-l border-border bg-background p-5 shadow-2xl transition-all duration-300 ease-out md:w-[calc(100%-min(300px,34%))]">
            <AdminContextBar
              mode={editorMode}
              deckName={deckLabel(selectedContent)}
              slideNumber={selectedAsset?.slideNumber}
              slideTotal={deckSlides.length}
              nextSlideLabel={nextSlide ? `Slide ${nextSlide.slideNumber} — ${slideLabel(nextSlide)}` : null}
              reviewedCount={reviewedCount}
              canGoPrev={selectedSlideIndex > 0}
              canGoNext={selectedSlideIndex >= 0 && selectedSlideIndex < deckSlides.length - 1}
              busy={busy}
              onNavigateUploaded={clearSelection}
              onNavigateDeck={openDeckOverview}
              onPrev={() => goToAdjacentSlide(-1)}
              onNext={() => goToAdjacentSlide(1)}
              onJumpToNextReview={editorMode === "slide" ? jumpToNextReview : undefined}
              onSave={editorMode === "slide" ? saveSlide : saveDeck}
              saveLabel={editorMode === "slide" ? "Save slide" : "Save deck defaults"}
            />

            {editorMode === "slide" && selectedAsset && slideForm ? (
              <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(320px,1fr)]">
                <div className="space-y-4">
                  <SlidePreviewPanel asset={selectedAsset} />
                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">Hide from gallery</div>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          Keeps this slide in the uploaded deck and admin library, but removes it from the live catalog
                          gallery. Download original is unchanged.
                        </p>
                      </div>
                      <Switch
                        checked={slideForm.hiddenFromGallery}
                        disabled={busy}
                        onCheckedChange={(checked) => void setHiddenFromGallery(checked)}
                        aria-label="Hide slide from gallery"
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="text-xs font-medium uppercase text-muted-foreground">Inherited deck context</div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Read-only here. Client, platform, domain, and type are set under deck defaults and apply to every slide.
                    </p>
                    {inheritedDeckRows(deckForm).length ? (
                      <div className="mt-3 grid gap-2 text-sm">
                        {inheritedDeckRows(deckForm).map((row) => (
                          <div key={row.label} className="flex justify-between gap-3">
                            <span className="text-muted-foreground">{row.label}</span>
                            <span className="text-right font-medium">{row.value}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-muted-foreground">No deck defaults filled in yet.</p>
                    )}
                    <Button type="button" variant="outline" size="sm" className="mt-3 w-full" onClick={openDeckDefaults}>
                      Edit deck defaults
                    </Button>

                  </div>
                </div>

                <div className="grid content-start gap-4 lg:grid-cols-2">
                  <label className="space-y-2 lg:col-span-2">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Original slide title</span>
                    <Input value={slideForm.title} onChange={(event) => updateSlideForm("title", event.target.value)} />
                  </label>
                  <label className="space-y-2 lg:col-span-2">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Internal summary</span>
                    <Textarea
                      value={slideForm.summary}
                      onChange={(event) => updateSlideForm("summary", event.target.value)}
                      className="min-h-36"
                    />
                  </label>
                  <ComboboxField
                    label="Slide category"
                    value={slideForm.taxonomyCategory}
                    suggestions={facets.taxonomyCategories}
                    onChange={(value) => updateSlideForm("taxonomyCategory", value)}
                    placeholder="Methodology"
                    tooltip="The primary content theme of this slide — e.g., Methodology, Credentials, Commercials, Delivery plan."
                  />
                  <SelectField
                    label="Slide type"
                    value={slideForm.slideType}
                    options={slideTypes}
                    onChange={(value) => updateSlideForm("slideType", value)}
                    tooltip="The structural role of this slide in a deck — title, section opener, content, or closing."
                  />
                  <SelectField
                    label="Solution plan layer"
                    value={slideForm.solutionPlanLayer}
                    options={solutionPlanLayers}
                    onChange={(value) => updateSlideForm("solutionPlanLayer", value)}
                    tooltip="Where this slide fits in the Solution Plan Pyramid — from Vision at the top to Price/Commercial Offer at the bottom."
                  />
                  <ComboboxField
                    label="Section context"
                    value={slideForm.sectionContext}
                    suggestions={facets.sectionContexts}
                    onChange={(value) => updateSlideForm("sectionContext", value)}
                    placeholder="Delivery approach"
                    tooltip="Which section of the proposal this slide belongs to — inherited from the nearest preceding agenda or section divider slide."
                  />
                  <label className="flex items-center gap-2 pt-6 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={slideForm.needsReview}
                      onChange={(event) => updateSlideForm("needsReview", event.target.checked)}
                      className="h-4 w-4 rounded border-border"
                    />
                    Needs metadata review
                  </label>
                  <SelectField
                    label="Approval status"
                    value={slideForm.approvalStatus}
                    options={approvalStatuses}
                    onChange={(value) => updateSlideForm("approvalStatus", value as ApprovalStatus)}
                    tooltip="Governance status — Draft (not reviewed), Approved (ready to reuse), Restricted (sensitive), Retired (outdated)."
                  />
                  <SelectField
                    label="Editability"
                    value={slideForm.editabilityScore}
                    options={editabilityScores}
                    onChange={(value) => updateSlideForm("editabilityScore", value as EditabilityScore)}
                    tooltip="How safe it is to modify this slide — High (freely editable), Medium (edit with care), Low (mostly locked), Static (do not edit)."
                  />
                  <div className="lg:col-span-2">
                    <TagInputField
                      label="Slide-specific tags"
                      tags={parseTags(slideForm.tags)}
                      suggestions={allTags}
                      onChange={(tags) => updateSlideForm("tags", tags.join(", "))}
                      placeholder="Add a tag..."
                    />
                  </div>
                  {(slideForm.confidenceScore || slideForm.classificationReason) && (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 lg:col-span-2">
                      <div className="text-xs font-medium uppercase text-muted-foreground">AI Classification</div>
                      <div className="mt-2 flex items-center gap-3">
                        {slideForm.confidenceScore && (
                          <Badge tone="neutral">
                            {Math.round(Number(slideForm.confidenceScore) * 100)}% confidence
                          </Badge>
                        )}
                      </div>
                      {slideForm.classificationReason && (
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          {slideForm.classificationReason}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {editorMode === "deck" && deckForm ? (
              <div className="mt-5">
                <p className="mb-4 text-sm text-muted-foreground">
                  {deckSlides.length} slides extracted, {reviewedCount} approved. Saving deck defaults updates shared
                  metadata for this deck. Changing deck status applies that status to every slide in one step.
                </p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <label className="space-y-2 md:col-span-2">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Deck name</span>
                    <Input value={deckForm.name} onChange={(event) => updateDeckForm("name", event.target.value)} />
                  </label>
                  <ComboboxField
                    label="Client"
                    value={deckForm.clientName}
                    suggestions={facets.clients}
                    onChange={(value) => updateDeckForm("clientName", value)}
                    placeholder="Aspen"
                    tooltip="The client or prospect this deck was created for. Helps group and search by client."
                  />
                  <SelectField
                    label="Content type"
                    value={deckForm.deckContentType}
                    options={deckContentTypes}
                    onChange={(value) => updateDeckForm("deckContentType", value)}
                    tooltip="What kind of deck this is — proposal, case study, qualifications, template, credentials, or brand guidelines."
                  />
                  <ComboboxField
                    label="Industry"
                    value={deckForm.industry}
                    suggestions={facets.industries}
                    onChange={(value) => updateDeckForm("industry", value)}
                    placeholder="Insurance"
                    tooltip="The target industry vertical — e.g., Insurance, Banking, Healthcare. Used to filter relevant content for future proposals."
                  />
                  <ComboboxField
                    label="Domain"
                    value={deckForm.domain}
                    suggestions={facets.domains}
                    onChange={(value) => updateDeckForm("domain", value)}
                    placeholder="Enterprise transformation"
                    tooltip="The business domain or capability area — e.g., Enterprise transformation, Claims modernization, Digital strategy."
                  />
                  <ComboboxField
                    label="Platform"
                    value={deckForm.platform}
                    suggestions={facets.platforms}
                    onChange={(value) => updateDeckForm("platform", value)}
                    placeholder="Guidewire Cloud"
                    tooltip="The primary technology platform — e.g., Guidewire Cloud, Salesforce, ServiceNow. Helps match slides to platform-specific proposals."
                  />
                  <ComboboxField
                    label="Archetype"
                    value={deckForm.proposalArchetype}
                    suggestions={facets.archetypes}
                    onChange={(value) => updateDeckForm("proposalArchetype", value)}
                    placeholder="Core Implementation"
                    tooltip="The proposal pattern — e.g., Core Implementation, Strategy Advisory, Migration, Managed Service. Drives template selection for generated proposals."
                  />
                  <ComboboxField
                    label="Offering"
                    value={deckForm.offering}
                    suggestions={facets.offerings}
                    onChange={(value) => updateDeckForm("offering", value)}
                    placeholder="ClaimCenter upgrade"
                    tooltip="The specific service or product offering — e.g., ClaimCenter upgrade, PolicyCenter implementation, Cloud migration."
                  />
                  <SelectField
                    label="Evidence type"
                    value={deckForm.reusableEvidenceType}
                    options={reusableEvidenceTypes}
                    onChange={(value) => updateDeckForm("reusableEvidenceType", value)}
                    tooltip="What kind of reusable evidence this deck provides — proposal response, case study, qualification, proof point, or template."
                  />
                  <SelectField
                    label="Confidentiality"
                    value={deckForm.confidentiality}
                    options={confidentialityLevels}
                    onChange={(value) => updateDeckForm("confidentiality", value)}
                    tooltip="Sensitivity level — Internal (team only), Client confidential (client-restricted), Restricted (named access), Public approved (shareable)."
                  />
                  <SelectField
                    label="Deck status"
                    value={deckForm.approvalStatus}
                    options={approvalStatuses}
                    onChange={(value) => updateDeckForm("approvalStatus", value as ApprovalStatus)}
                    tooltip="Governance status applied to all slides in this deck. Changing this updates every slide's status in one step."
                  />
                  <label className="space-y-2 md:col-span-2 xl:col-span-4">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Implementation context</span>
                    <Textarea
                      value={deckForm.implementationContext}
                      onChange={(event) => updateDeckForm("implementationContext", event.target.value)}
                      className="min-h-28"
                      placeholder="Tier 1 insurer, Guidewire Cloud migration, billing integration, regional scope..."
                    />
                  </label>
                </div>
              </div>
            ) : null}


          </section>
        ) : null}
      </div>
    </div>
  );
}
