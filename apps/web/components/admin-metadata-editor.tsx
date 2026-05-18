"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileStack,
  Layers3,
  Loader2,
  Save,
  Search,
  Tags,
  Trash2
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { deleteSourceDeck, fetchAssets, fetchUploadHistory, mediaUrl, updateAssetMetadata, updateSourceDeckMetadata } from "@/lib/api";
import type { ApprovalStatus, EditabilityScore, SlideAsset, UploadHistory } from "@/lib/types";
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

function deckInitial(content: ContentItem): string {
  return (content.clientName ?? content.deckName ?? content.name).trim().charAt(0).toUpperCase() || "D";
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

function SelectField({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-2">
      <span className="text-xs font-medium uppercase text-muted-foreground">{label}</span>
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
    <div className={cn("aspect-[16/9] w-24 shrink-0 overflow-hidden rounded-md bg-white", className)}>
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
  const [assets, setAssets] = useState<SlideAsset[]>([]);
  const [uploads, setUploads] = useState<UploadHistory[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [deckEditorOpen, setDeckEditorOpen] = useState(false);
  const [slideForm, setSlideForm] = useState<SlideFormState | null>(null);
  const [deckForm, setDeckForm] = useState<DeckFormState | null>(null);
  const [contentQuery, setContentQuery] = useState("");
  const [slideQuery, setSlideQuery] = useState("");
  const [online, setOnline] = useState(false);
  const [message, setMessage] = useState("Loading uploaded content");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setBusy(true);
    try {
      const [assetResponse, uploadResponse] = await Promise.all([
        fetchAssets({ includeContent: true, limit: 250 }),
        fetchUploadHistory()
      ]);
      setAssets(assetResponse.items);
      setUploads(uploadResponse);

      const deckIds = new Set(assetResponse.items.map((asset) => asset.sourceDeckId));
      setSelectedDeckId((current) => (current && deckIds.has(current) ? current : ""));
      setOnline(true);
      setMessage(assetResponse.items.length ? "Live content library" : "No uploaded content yet. Upload a PPTX deck first.");
    } catch {
      setAssets([]);
      setUploads([]);
      setSelectedDeckId("");
      setSelectedId("");
      setDeckEditorOpen(false);
      setOnline(false);
      setMessage("API unavailable. Start the backend to edit real metadata.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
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
    const normalized = slideQuery.trim().toLowerCase();
    if (!normalized) return deckSlides;
    return deckSlides.filter((asset) =>
      `${asset.slideNumber} ${asset.title} ${asset.summary} ${asset.taxonomyCategory} ${asset.slideType} ${asset.solutionPlanLayer} ${asset.sectionContext} ${asset.tags.join(" ")}`.toLowerCase().includes(normalized)
    );
  }, [deckSlides, slideQuery]);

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

  useEffect(() => {
    if (!deckSlides.length) {
      setSelectedId("");
      return;
    }
    setSelectedId((current) => (current && deckSlides.some((asset) => asset.id === current) ? current : ""));
  }, [deckSlides]);

  useEffect(() => {
    setDeckForm(selectedContent ? toDeckForm(selectedContent) : null);
  }, [selectedContent]);

  useEffect(() => {
    setSlideForm(selectedAsset ? toSlideForm(selectedAsset) : null);
  }, [selectedAsset]);

  function updateSlideForm<K extends keyof SlideFormState>(key: K, value: SlideFormState[K]) {
    setSlideForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateDeckForm<K extends keyof DeckFormState>(key: K, value: DeckFormState[K]) {
    setDeckForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function selectContent(deckId: string) {
    setSelectedDeckId(deckId);
    setSelectedId("");
    setDeckEditorOpen(false);
    setSlideQuery("");
  }

  function goToAdjacentSlide(direction: -1 | 1) {
    if (selectedSlideIndex < 0) return;
    const next = deckSlides[selectedSlideIndex + direction];
    if (next) {
      setDeckEditorOpen(false);
      setSelectedId(next.id);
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
        setMessage(
          `Deck defaults saved. ${deckForm.approvalStatus} applied to all ${deckSlides.length} slides. You can still change individual slides afterward.`
        );
      } else {
        setMessage("Deck defaults saved");
      }
      await refresh();
    } catch {
      setMessage("Deck metadata save failed. Check the API server.");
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
        needsReview: slideForm.needsReview,
        approvalStatus: slideForm.approvalStatus,
        editabilityScore: slideForm.editabilityScore,
        tags: parseTags(slideForm.tags)
      });
      setAssets((current) => current.map((asset) => (asset.id === updated.id ? updated : asset)));
      setMessage("Slide metadata saved");
    } catch {
      setMessage("Slide metadata save failed. Check the API server.");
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
        setSelectedDeckId("");
        setSelectedId("");
        setDeckEditorOpen(false);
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
      <div
        className={cn(
          "grid min-h-[calc(100dvh-13rem)] transition-[grid-template-columns] duration-300 ease-out",
          !selectedContent ? "xl:grid-cols-[minmax(360px,520px)]" : null,
          selectedContent && !selectedAsset && !deckEditorOpen ? "xl:grid-cols-[76px_minmax(0,1fr)]" : null,
          selectedContent && (selectedAsset || deckEditorOpen) ? "xl:grid-cols-[76px_132px_minmax(0,1fr)]" : null
        )}
      >
        <aside className={cn("min-w-0 border-b border-border xl:border-b-0 xl:border-r", selectedContent ? "p-2" : "p-4")}>
          {selectedContent ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-sm font-semibold text-background">
                D
              </div>
              <span className={cn("h-2 w-2 rounded-full", online ? "bg-success" : "bg-warning")} />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold">Uploaded content</h2>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{message}</p>
                </div>
                <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
              </div>
              <div className="relative mt-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={contentQuery} onChange={(event) => setContentQuery(event.target.value)} className="pl-9" placeholder="Find upload" />
              </div>
            </>
          )}
          <div className={cn("deckr-scrollbar max-h-[760px] overflow-auto pr-1", selectedContent ? "mt-5 space-y-2" : "mt-4 space-y-2")}>
            {filteredContent.map((content) => (
              <div
                key={content.deckId}
                className={cn(
                  "w-full transition hover:bg-muted/40",
                  selectedContent
                    ? "rounded-xl"
                    : "rounded-xl border p-3 text-left hover:border-foreground/25",
                  selectedDeckId === content.deckId
                    ? selectedContent
                      ? "bg-foreground text-background"
                      : "border-foreground bg-surface"
                    : selectedContent
                      ? "text-muted-foreground"
                      : "border-border bg-surface"
                )}
              >
                {selectedContent ? (
                  <button
                    type="button"
                    onClick={() => selectContent(content.deckId)}
                    title={deckLabel(content)}
                    className="flex h-12 w-full items-center justify-center rounded-xl"
                  >
                    <span className="text-sm font-semibold">{deckInitial(content)}</span>
                  </button>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => selectContent(content.deckId)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-semibold">{deckLabel(content)}</div>
                        <div className="mt-1 truncate text-xs text-muted-foreground">{content.name}</div>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <FileStack className="h-4 w-4 text-muted-foreground" />
                        <button
                          type="button"
                          onClick={() => void deleteContent(content)}
                          disabled={busy}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Delete ${deckLabel(content)}`}
                          title={`Delete ${deckLabel(content)}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectContent(content.deckId)}
                      className="mt-3 block w-full text-left"
                    >
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="blue">{content.slideCount} slides</Badge>
                        {content.deckContentType ? <Badge>{content.deckContentType}</Badge> : null}
                        {content.approvalStatus ? <Badge tone={statusTone(content.approvalStatus)}>{content.approvalStatus}</Badge> : null}
                      </div>
                      {content.createdAt ? (
                        <div className="mt-2 text-xs text-muted-foreground">{formatDate(content.createdAt)}</div>
                      ) : null}
                    </button>
                  </>
                )}
              </div>
            ))}
            {!filteredContent.length ? (
              <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm leading-6 text-muted-foreground">
                No uploaded content to edit yet. Upload a PPTX deck first.
              </div>
            ) : null}
          </div>
        </aside>

        {selectedContent ? (
          <section className={cn("min-w-0 border-b border-border xl:border-b-0 xl:border-r", selectedAsset || deckEditorOpen ? "p-2" : "p-5")}>
            {selectedAsset || deckEditorOpen ? (
              <>
                <div className="flex flex-col items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
                    <Layers3 className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Badge tone="blue">{deckSlides.length}</Badge>
                </div>
                <div className="deckr-scrollbar mt-5 max-h-[720px] space-y-2 overflow-auto pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId("");
                      setDeckEditorOpen(true);
                    }}
                    title="Deck metadata"
                    className={cn(
                      "flex h-12 w-full items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground",
                      deckEditorOpen ? "bg-muted text-foreground" : null
                    )}
                  >
                    <FileStack className="h-4 w-4" />
                  </button>
                  {filteredSlides.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        setDeckEditorOpen(false);
                        setSelectedId(asset.id);
                      }}
                      title={`${slideLabel(asset)} - slide ${asset.slideNumber}`}
                      className={cn(
                        "w-full rounded-xl p-1 transition hover:bg-muted",
                        selectedAsset?.id === asset.id ? "bg-muted" : "bg-transparent"
                      )}
                    >
                      <SlideMiniature asset={asset} className="w-full rounded-lg" />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Layers3 className="h-4 w-4 text-muted-foreground" />
                      <h2 className="text-sm font-semibold">Slides in deck</h2>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{deckLabel(selectedContent)}</p>
                  </div>
                  {deckSlides.length ? <Badge tone="blue">{deckSlides.length}</Badge> : null}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedId("");
                    setDeckEditorOpen(true);
                  }}
                  className="mt-4 w-full rounded-2xl border border-foreground bg-surface p-4 text-left transition hover:bg-muted/40"
                >
                  <div className="text-xs font-medium text-muted-foreground">Deck-level context</div>
                  <div className="mt-1 text-base font-semibold">Parent metadata and defaults</div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge>{deckForm?.deckContentType || "Content type pending"}</Badge>
                    <Badge tone={statusTone(deckForm?.approvalStatus ?? "Draft")}>{deckForm?.approvalStatus ?? "Draft"}</Badge>
                  </div>
                </button>

                <div className="relative mt-4">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={slideQuery} onChange={(event) => setSlideQuery(event.target.value)} className="pl-9" placeholder="Find slide in this deck" />
                </div>
                <div className="deckr-scrollbar mt-4 grid max-h-[680px] gap-3 overflow-auto pr-1 md:grid-cols-2 xl:grid-cols-3">
                  {filteredSlides.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        setDeckEditorOpen(false);
                        setSelectedId(asset.id);
                      }}
                      className="rounded-2xl border border-border bg-surface p-3 text-left transition hover:border-foreground/25 hover:bg-muted/40"
                    >
                      <SlideMiniature asset={asset} className="w-full rounded-lg" />
                      <div className="mt-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-muted-foreground">Slide {asset.slideNumber}</div>
                          <div className="mt-1 line-clamp-2 text-sm font-semibold leading-5">{slideLabel(asset)}</div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {asset.needsReview ? <Badge tone="amber">Review</Badge> : null}
                          <Badge tone={statusTone(asset.approvalStatus)}>{asset.approvalStatus}</Badge>
                        </div>
                      </div>
                    </button>
                  ))}
                  {!filteredSlides.length ? (
                    <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm leading-6 text-muted-foreground md:col-span-2 xl:col-span-3">
                      No slides match this filter inside the selected deck.
                    </div>
                  ) : null}
                </div>
              </>
            )}
          </section>
        ) : null}

        {selectedContent && selectedAsset ? (
          <section className="min-w-0 p-5">
            {selectedAsset && slideForm ? (
              <>
                <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="text-base font-semibold">Slide metadata</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Slide {selectedAsset.slideNumber} of {selectedContent ? deckLabel(selectedContent) : "selected content"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => goToAdjacentSlide(-1)} disabled={selectedSlideIndex <= 0}>
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button variant="outline" onClick={() => goToAdjacentSlide(1)} disabled={selectedSlideIndex < 0 || selectedSlideIndex >= deckSlides.length - 1}>
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="primary" onClick={saveSlide} disabled={busy}>
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save slide
                    </Button>
                  </div>
                </div>

                <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(420px,0.9fr)_minmax(420px,1fr)]">
                  <div className="space-y-4">
                    <SlidePreviewPanel asset={selectedAsset} />
                    <div className="rounded-xl border border-border bg-surface p-4">
                      <div className="text-xs font-medium uppercase text-muted-foreground">Inherited deck context</div>
                      <div className="mt-3 grid gap-2 text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="text-muted-foreground">Client</span>
                          <span className="text-right font-medium">{deckForm?.clientName || "Unset"}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-muted-foreground">Type</span>
                          <span className="text-right font-medium">{deckForm?.deckContentType || "Unset"}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-muted-foreground">Platform</span>
                          <span className="text-right font-medium">{deckForm?.platform || "Unset"}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-muted-foreground">Domain</span>
                          <span className="text-right font-medium">{deckForm?.domain || "Unset"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid content-start gap-4 lg:grid-cols-2">
                    <label className="space-y-2 lg:col-span-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Original slide title</span>
                      <Input value={slideForm.title} onChange={(event) => updateSlideForm("title", event.target.value)} />
                    </label>
                    <label className="space-y-2 lg:col-span-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Internal summary</span>
                      <Textarea value={slideForm.summary} onChange={(event) => updateSlideForm("summary", event.target.value)} className="min-h-36" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Slide category</span>
                      <Input value={slideForm.taxonomyCategory} onChange={(event) => updateSlideForm("taxonomyCategory", event.target.value)} />
                    </label>
                    <SelectField
                      label="Slide type"
                      value={slideForm.slideType}
                      options={slideTypes}
                      onChange={(value) => updateSlideForm("slideType", value)}
                    />
                    <SelectField
                      label="Solution plan layer"
                      value={slideForm.solutionPlanLayer}
                      options={solutionPlanLayers}
                      onChange={(value) => updateSlideForm("solutionPlanLayer", value)}
                    />
                    <label className="space-y-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Section context</span>
                      <Input value={slideForm.sectionContext} onChange={(event) => updateSlideForm("sectionContext", event.target.value)} />
                    </label>
                    <label className="space-y-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Confidence</span>
                      <Input
                        value={slideForm.confidenceScore}
                        onChange={(event) => updateSlideForm("confidenceScore", event.target.value)}
                        placeholder="0.92"
                      />
                    </label>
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
                    />
                    <SelectField
                      label="Editability"
                      value={slideForm.editabilityScore}
                      options={editabilityScores}
                      onChange={(value) => updateSlideForm("editabilityScore", value as EditabilityScore)}
                    />
                    <label className="space-y-2 lg:col-span-2">
                      <span className="text-xs font-medium uppercase text-muted-foreground">Classification reason</span>
                      <Textarea
                        value={slideForm.classificationReason}
                        onChange={(event) => updateSlideForm("classificationReason", event.target.value)}
                        className="min-h-20"
                      />
                    </label>
                    <label className="space-y-2 lg:col-span-2">
                      <span className="inline-flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
                        <Tags className="h-3.5 w-3.5" />
                        Slide-specific tags
                      </span>
                      <Input value={slideForm.tags} onChange={(event) => updateSlideForm("tags", event.target.value)} placeholder="Comma-separated tags" />
                    </label>
                    <div className="rounded-xl border border-border bg-surface p-4 lg:col-span-2">
                      <div className="text-xs font-medium uppercase text-muted-foreground">Current slide tags</div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {parseTags(slideForm.tags).length ? (
                          parseTags(slideForm.tags).map((tag) => (
                            <Badge key={tag} tone="blue">{tag}</Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">No slide-specific tags yet.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {selectedContent && !selectedAsset && deckEditorOpen && deckForm ? (
          <section className="min-w-0 p-5">
            <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase text-muted-foreground">Deck defaults</div>
                <h2 className="mt-1 text-lg font-semibold">{deckLabel(selectedContent)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {deckSlides.length} slides extracted, {reviewedCount} approved. Saving deck defaults updates shared metadata for this deck. Changing deck status applies that status to every slide in one step; you can still set individual slides to Draft or another status afterward.
                </p>
              </div>
              <Button variant="primary" onClick={saveDeck} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save deck defaults
              </Button>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Deck name</span>
                <Input value={deckForm.name} onChange={(event) => updateDeckForm("name", event.target.value)} />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Client</span>
                <Input value={deckForm.clientName} onChange={(event) => updateDeckForm("clientName", event.target.value)} placeholder="Aspen" />
              </label>
              <SelectField
                label="Content type"
                value={deckForm.deckContentType}
                options={deckContentTypes}
                onChange={(value) => updateDeckForm("deckContentType", value)}
              />
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Industry</span>
                <Input value={deckForm.industry} onChange={(event) => updateDeckForm("industry", event.target.value)} placeholder="Insurance" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Domain</span>
                <Input value={deckForm.domain} onChange={(event) => updateDeckForm("domain", event.target.value)} placeholder="Enterprise transformation" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Platform</span>
                <Input value={deckForm.platform} onChange={(event) => updateDeckForm("platform", event.target.value)} placeholder="Guidewire Cloud" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Archetype</span>
                <Input value={deckForm.proposalArchetype} onChange={(event) => updateDeckForm("proposalArchetype", event.target.value)} placeholder="Core Implementation" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium uppercase text-muted-foreground">Offering</span>
                <Input value={deckForm.offering} onChange={(event) => updateDeckForm("offering", event.target.value)} placeholder="ClaimCenter upgrade" />
              </label>
              <SelectField
                label="Evidence type"
                value={deckForm.reusableEvidenceType}
                options={reusableEvidenceTypes}
                onChange={(value) => updateDeckForm("reusableEvidenceType", value)}
              />
              <SelectField
                label="Confidentiality"
                value={deckForm.confidentiality}
                options={confidentialityLevels}
                onChange={(value) => updateDeckForm("confidentiality", value)}
              />
              <SelectField
                label="Deck status"
                value={deckForm.approvalStatus}
                options={approvalStatuses}
                onChange={(value) => updateDeckForm("approvalStatus", value as ApprovalStatus)}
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
          </section>
        ) : null}

      </div>
    </div>
  );
}
