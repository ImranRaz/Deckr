"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Layers3, Loader2, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ComboboxField, TagInputField } from "@/components/ui/combobox-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteKnowledgeAsset,
  fetchAssetFacets,
  fetchKnowledgeAssets,
  updateKnowledgeAsset,
} from "@/lib/api";
import type { ApprovalStatus, AssetFacets, KnowledgeAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

const approvalStatuses: ApprovalStatus[] = ["Draft", "Approved", "Restricted", "Retired"];
const knowledgeCategories = [
  "API Reference",
  "Platform Documentation",
  "Configuration Guide",
  "Best Practices",
  "Architecture Reference",
  "Process Documentation",
  "Training Material",
];

type SheetFormState = {
  title: string;
  summary: string;
  taxonomyCategory: string;
  domain: string;
  platform: string;
  approvalStatus: ApprovalStatus;
  needsReview: boolean;
  hiddenFromGallery: boolean;
  tags: string;
};

type FileGroup = {
  sourceFileId: string;
  filename: string;
  assets: KnowledgeAsset[];
};

function toSheetForm(asset: KnowledgeAsset): SheetFormState {
  return {
    title: asset.title,
    summary: asset.summary,
    taxonomyCategory: asset.taxonomyCategory ?? "",
    domain: asset.domain ?? "",
    platform: asset.platform ?? "",
    approvalStatus: asset.approvalStatus,
    needsReview: asset.needsReview,
    hiddenFromGallery: asset.hiddenFromGallery,
    tags: (asset.tags ?? []).join(", "),
  };
}

function parseTags(value: string): string[] {
  const seen = new Set<string>();
  return value.split(",").map((t) => t.trim()).filter((t) => {
    if (!t) return false;
    const k = t.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function statusTone(status: string): "green" | "neutral" | "amber" | "red" {
  if (status === "Approved") return "green";
  if (status === "Restricted") return "amber";
  if (status === "Retired") return "red";
  return "neutral";
}

function AssetIcon({ kind, className }: { kind: string; className?: string }) {
  if (kind === "reference_data" || kind === "spreadsheet") {
    return <FileSpreadsheet className={cn("text-green-600", className)} />;
  }
  return <FileText className={cn("text-red-500", className)} />;
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="space-y-2">
      <span className="text-xs font-medium uppercase text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm shadow-control outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-foreground/10">
        <option value="">Unset</option>
        {options.map((o) => (<option key={o} value={o}>{o}</option>))}
      </select>
    </label>
  );
}

const adminContentWidth = "mx-auto w-full max-w-4xl";

export function KnowledgeAssetEditor() {
  const [assets, setAssets] = useState<KnowledgeAsset[]>([]);
  const [selectedFileId, setSelectedFileId] = useState("");
  const [selectedSheetId, setSelectedSheetId] = useState("");
  const [fileDefaultsOpen, setFileDefaultsOpen] = useState(false);
  const [sheetForm, setSheetForm] = useState<SheetFormState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [facets, setFacets] = useState<AssetFacets | null>(null);

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const [response, facetData] = await Promise.all([
        fetchKnowledgeAssets({ includeHidden: true, limit: 250 }),
        fetchAssetFacets(),
      ]);
      setAssets(response.items);
      setFacets(facetData);
      setOnline(true);
    } catch {
      setAssets([]);
      setOnline(false);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const fileGroups = useMemo((): FileGroup[] => {
    const map = new Map<string, FileGroup>();
    for (const item of assets) {
      if (!map.has(item.sourceFileId)) {
        map.set(item.sourceFileId, { sourceFileId: item.sourceFileId, filename: item.originalFilename ?? item.title, assets: [] });
      }
      map.get(item.sourceFileId)!.assets.push(item);
    }
    return Array.from(map.values());
  }, [assets]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return fileGroups;
    return fileGroups.filter((g) => g.filename.toLowerCase().includes(q) || g.assets.some((a) => a.title.toLowerCase().includes(q)));
  }, [fileGroups, searchQuery]);

  const selectedGroup = useMemo(() => fileGroups.find((g) => g.sourceFileId === selectedFileId), [fileGroups, selectedFileId]);
  const selectedSheet = useMemo(() => assets.find((a) => a.id === selectedSheetId), [assets, selectedSheetId]);

  useEffect(() => {
    setSheetForm(selectedSheet ? toSheetForm(selectedSheet) : null);
  }, [selectedSheet]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const a of assets) for (const t of a.tags) if (t.trim()) s.add(t.trim());
    return Array.from(s).sort();
  }, [assets]);

  const navDepth = useMemo(() => {
    if (selectedSheetId || fileDefaultsOpen) return 2;
    if (selectedFileId) return 1;
    return 0;
  }, [selectedFileId, selectedSheetId, fileDefaultsOpen]);

  function selectFile(fileId: string) {
    setSelectedFileId(fileId);
    setSelectedSheetId("");
    setFileDefaultsOpen(false);
  }

  function clearSelection() {
    setSelectedFileId("");
    setSelectedSheetId("");
    setFileDefaultsOpen(false);
  }

  function openFileDefaults() {
    setSelectedSheetId("");
    setFileDefaultsOpen(true);
  }

  function openSheetList() {
    setSelectedSheetId("");
    setFileDefaultsOpen(false);
  }

  function updateSheetForm<K extends keyof SheetFormState>(key: K, value: SheetFormState[K]) {
    setSheetForm((c) => (c ? { ...c, [key]: value } : c));
  }

  async function saveSheet() {
    if (!sheetForm || !selectedSheet) return;
    setBusy(true);
    try {
      const updated = await updateKnowledgeAsset(selectedSheet.id, {
        title: sheetForm.title,
        summary: sheetForm.summary,
        taxonomyCategory: sheetForm.taxonomyCategory || undefined,
        domain: sheetForm.domain || undefined,
        platform: sheetForm.platform || undefined,
        approvalStatus: sheetForm.approvalStatus,
        needsReview: sheetForm.needsReview,
        hiddenFromGallery: sheetForm.hiddenFromGallery,
        tags: parseTags(sheetForm.tags),
      });
      setAssets((c) => c.map((a) => (a.id === updated.id ? updated : a)));
      toast.success("Sheet metadata saved");
    } catch {
      toast.error("Save failed. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  async function saveFileDefaults() {
    if (!sheetForm || !selectedGroup) return;
    setBusy(true);
    try {
      for (const asset of selectedGroup.assets) {
        await updateKnowledgeAsset(asset.id, {
          taxonomyCategory: sheetForm.taxonomyCategory || undefined,
          domain: sheetForm.domain || undefined,
          platform: sheetForm.platform || undefined,
          approvalStatus: sheetForm.approvalStatus,
          tags: parseTags(sheetForm.tags),
        });
      }
      await refresh();
      toast.success(`File defaults applied to all ${selectedGroup.assets.length} sheets`);
    } catch {
      toast.error("Save failed. Check the API server.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteFile(group: FileGroup) {
    if (!window.confirm(`Delete "${group.filename}" and all ${group.assets.length} sheets? This cannot be undone.`)) return;
    setBusy(true);
    try {
      for (const a of group.assets) await deleteKnowledgeAsset(a.id);
      clearSelection();
      await refresh();
      toast.success("Document deleted");
    } catch { toast.error("Delete failed."); }
    finally { setBusy(false); }
  }

  // When fileDefaultsOpen, use first sheet as seed for form
  useEffect(() => {
    if (fileDefaultsOpen && selectedGroup) {
      const first = selectedGroup.assets[0];
      setSheetForm({
        title: selectedGroup.filename,
        summary: "",
        taxonomyCategory: first.taxonomyCategory ?? "",
        domain: first.domain ?? "",
        platform: first.platform ?? "",
        approvalStatus: first.approvalStatus,
        needsReview: false,
        hiddenFromGallery: false,
        tags: (first.tags ?? []).join(", "),
      });
    }
  }, [fileDefaultsOpen, selectedGroup]);

  return (
    <div className="h-full overflow-hidden bg-background">
      <div className="relative h-full min-h-[calc(100dvh-13rem)] overflow-hidden">
        {navDepth === 2 && (
          <button type="button" className="absolute inset-0 z-10 bg-foreground/10 transition-opacity duration-300" onClick={openSheetList} aria-label="Go back" />
        )}

        {/* Panel 0: File list */}
        <aside className={cn(
          "absolute inset-y-0 inset-x-0 z-0 flex flex-col bg-background transition-all duration-300 ease-out",
          navDepth === 0 && "translate-x-0 opacity-100",
          navDepth >= 1 && "pointer-events-none -translate-x-full opacity-0"
        )}>
          <div className={cn("flex h-full min-h-0 flex-col p-4 sm:px-6", adminContentWidth)}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Knowledge Assets</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fileGroups.length ? `${fileGroups.length} file${fileGroups.length === 1 ? "" : "s"} · ${assets.length} total sheets` : "No knowledge assets uploaded yet."}
                </p>
              </div>
              <Badge tone={online ? "green" : "amber"}>{online ? "Live" : "Offline"}</Badge>
            </div>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" placeholder="Find document" />
            </div>
            <div className="deckr-scrollbar mt-4 min-h-0 flex-1 overflow-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredGroups.map((group) => {
                  const first = group.assets[0];
                  const totalRows = group.assets.reduce((sum, a) => sum + (a.rowCount ?? 0), 0);
                  return (
                    <div key={group.sourceFileId} className="overflow-hidden rounded-xl border border-border bg-surface transition hover:border-foreground/25 hover:shadow-sm">
                      <button type="button" onClick={() => selectFile(group.sourceFileId)} className="flex w-full items-start gap-3 p-3 text-left">
                        <AssetIcon kind={first.assetKind} className="mt-0.5 h-5 w-5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold">{group.filename}</div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">{group.assets.length} {group.assets.length === 1 ? "sheet" : "sheets"}</div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <Badge tone="blue" size="sm">{totalRows} rows</Badge>
                            {first.taxonomyCategory && <Badge tone="neutral" size="sm">{first.taxonomyCategory}</Badge>}
                            <Badge tone={statusTone(first.approvalStatus)} size="sm">{first.approvalStatus}</Badge>
                          </div>
                        </div>
                      </button>
                      <div className="flex justify-end border-t border-border px-2 py-1">
                        <button type="button" onClick={() => void deleteFile(group)} disabled={busy} className="flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
                {!filteredGroups.length && (
                  <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground sm:col-span-2">
                    {assets.length ? "No documents match your search." : "Upload an Excel, PDF, or DOCX file to start."}
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Panel 1: Sheet list (narrow left when editor open, full when not) */}
        {selectedGroup && (
          <section className={cn(
            "absolute inset-y-0 z-20 flex flex-col bg-background transition-all duration-300 ease-out",
            navDepth === 1 && "inset-x-0 w-full",
            navDepth === 2 && "left-0 w-[min(300px,34%)] max-w-xs border-r border-border p-4 shadow-lg",
            navDepth === 0 && "pointer-events-none translate-x-full opacity-0"
          )}>
            <div className={cn("flex min-h-0 flex-1 flex-col", navDepth === 1 && cn(adminContentWidth, "p-4 sm:px-6"))}>
              {navDepth === 1 && (
                <nav className="mb-3 flex items-center gap-1.5 border-b border-border pb-3 text-sm">
                  <button type="button" onClick={clearSelection} className="text-muted-foreground transition hover:text-foreground">Knowledge Assets</button>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                  <span className="font-semibold">{selectedGroup.filename}</span>
                </nav>
              )}

              <div className="flex items-center gap-2 border-b border-border pb-3">
                {navDepth === 2 && (
                  <Button variant="secondary" size="icon" className="h-8 w-8 shrink-0" onClick={openSheetList}><ChevronLeft className="h-4 w-4" /></Button>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <AssetIcon kind={selectedGroup.assets[0].assetKind} className="h-4 w-4 shrink-0" />
                    <h2 className="truncate text-sm font-semibold">{selectedGroup.filename}</h2>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{selectedGroup.assets.length} sheets</p>
                </div>
                {navDepth === 2 && (
                  <Button variant="secondary" size="icon" className="h-8 w-8 shrink-0" onClick={clearSelection}><X className="h-4 w-4" /></Button>
                )}
              </div>

              {/* File defaults button */}
              <button
                type="button"
                onClick={openFileDefaults}
                className={cn(
                  "mt-3 w-full rounded-lg border border-border p-3 text-left transition",
                  fileDefaultsOpen ? "bg-muted" : "bg-surface hover:bg-muted/40"
                )}
              >
                <div className="text-xs font-medium text-muted-foreground">File defaults</div>
                <div className="mt-0.5 text-sm font-semibold">Shared metadata for all sheets</div>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                  {selectedGroup.assets[0].taxonomyCategory || "Category pending"} · {selectedGroup.assets[0].approvalStatus}
                </p>
              </button>

              {/* Sheet list */}
              <div className={cn("deckr-scrollbar mt-3 min-h-0 flex-1 overflow-auto pr-1", navDepth === 1 ? "grid gap-2 sm:grid-cols-2" : "space-y-2")}>
                {selectedGroup.assets.map((asset) => {
                  const isActive = selectedSheetId === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => { setSelectedSheetId(asset.id); setFileDefaultsOpen(false); }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-lg border border-border p-2 text-left transition",
                        isActive ? "bg-muted" : "bg-surface hover:bg-muted/40"
                      )}
                    >
                      <AssetIcon kind={asset.assetKind} className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-muted-foreground">{asset.sheetName ?? "Sheet"}</div>
                        <div className="mt-0.5 line-clamp-1 text-xs font-semibold leading-tight">{asset.title}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {asset.rowCount != null && <Badge tone="blue" size="sm">{asset.rowCount} rows</Badge>}
                          <Badge tone={statusTone(asset.approvalStatus)} size="sm">{asset.approvalStatus}</Badge>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Panel 2: Editor (sheet or file defaults) */}
        {selectedGroup && navDepth === 2 && sheetForm ? (
          <section className="deckr-scrollbar absolute inset-y-0 right-0 z-30 w-full overflow-auto border-l border-border bg-background p-5 shadow-2xl transition-all duration-300 ease-out md:w-[calc(100%-min(300px,34%))]">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <AssetIcon kind={selectedGroup.assets[0].assetKind} className="h-5 w-5" />
                <div>
                  <h2 className="text-sm font-semibold">{fileDefaultsOpen ? "File defaults" : selectedSheet?.title}</h2>
                  <div className="text-xs text-muted-foreground">
                    {fileDefaultsOpen
                      ? `Shared metadata applied to all ${selectedGroup.assets.length} sheets`
                      : `${selectedSheet?.sheetName ?? "Sheet"} · ${selectedSheet?.rowCount ?? 0} rows`}
                  </div>
                </div>
              </div>
              <Button onClick={fileDefaultsOpen ? saveFileDefaults : saveSheet} disabled={busy}>
                {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
                {fileDefaultsOpen ? "Save file defaults" : "Save sheet"}
              </Button>
            </div>

            {fileDefaultsOpen ? (
              /* File defaults editor */
              <div className="mt-5">
                <p className="mb-4 text-sm text-muted-foreground">
                  {selectedGroup.assets.length} sheets extracted. Saving file defaults updates shared metadata for all sheets. Changing status applies that status to every sheet in one step.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <ComboboxField label="Category" value={sheetForm.taxonomyCategory} suggestions={knowledgeCategories} onChange={(v) => updateSheetForm("taxonomyCategory", v)} placeholder="API Reference" />
                  <SelectField label="Approval status" value={sheetForm.approvalStatus} options={approvalStatuses} onChange={(v) => updateSheetForm("approvalStatus", v as ApprovalStatus)} />
                  <ComboboxField label="Domain" value={sheetForm.domain} suggestions={facets?.domains ?? []} onChange={(v) => updateSheetForm("domain", v)} placeholder="Insurance" />
                  <ComboboxField label="Platform" value={sheetForm.platform} suggestions={facets?.platforms ?? []} onChange={(v) => updateSheetForm("platform", v)} placeholder="Guidewire" />
                  <div className="md:col-span-2">
                    <TagInputField label="Tags (applied to all sheets)" tags={parseTags(sheetForm.tags)} suggestions={allTags} onChange={(tags) => updateSheetForm("tags", tags.join(", "))} placeholder="Add a tag..." />
                  </div>
                </div>
              </div>
            ) : selectedSheet ? (
              /* Sheet editor */
              <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(320px,1fr)]">
                {/* Data preview */}
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-md border border-border bg-white">
                    <div className="flex items-center justify-between border-b border-border bg-background px-3 py-2">
                      <div className="text-xs font-medium text-muted-foreground">{selectedSheet.sheetName ?? selectedSheet.assetKind}</div>
                      <Badge tone={statusTone(selectedSheet.approvalStatus)}>{selectedSheet.approvalStatus}</Badge>
                    </div>
                    <div className="max-h-[400px] overflow-x-auto overflow-y-auto p-3">
                      {selectedSheet.columnHeaders && selectedSheet.fullRows ? (
                        <table className="min-w-full text-xs">
                          <thead>
                            <tr className="border-b border-border">
                              {selectedSheet.columnHeaders.map((h, i) => (
                                <th key={i} className="whitespace-nowrap px-2 py-1 text-left font-medium text-muted-foreground">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {selectedSheet.fullRows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci} className="max-w-[200px] truncate px-2 py-1 text-foreground/80">{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <pre className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/80">
                          {selectedSheet.extractedText.slice(0, 3000) || "No content extracted."}
                        </pre>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">Hide from catalog</div>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">Keeps this sheet in the admin library but removes it from the catalog gallery.</p>
                      </div>
                      <Switch checked={sheetForm.hiddenFromGallery} disabled={busy} onCheckedChange={(checked) => updateSheetForm("hiddenFromGallery", checked)} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="text-xs font-medium uppercase text-muted-foreground">Inherited file context</div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">Read-only here. Category, domain, and platform are set under file defaults and apply to every sheet.</p>
                    <div className="mt-3 grid gap-2 text-sm">
                      {selectedGroup.assets[0].taxonomyCategory && (
                        <div className="flex justify-between gap-3"><span className="text-muted-foreground">Category</span><span className="text-right font-medium">{selectedGroup.assets[0].taxonomyCategory}</span></div>
                      )}
                      {selectedGroup.assets[0].domain && (
                        <div className="flex justify-between gap-3"><span className="text-muted-foreground">Domain</span><span className="text-right font-medium">{selectedGroup.assets[0].domain}</span></div>
                      )}
                      {selectedGroup.assets[0].platform && (
                        <div className="flex justify-between gap-3"><span className="text-muted-foreground">Platform</span><span className="text-right font-medium">{selectedGroup.assets[0].platform}</span></div>
                      )}
                    </div>
                    <Button type="button" variant="outline" size="sm" className="mt-3 w-full" onClick={openFileDefaults}>Edit file defaults</Button>
                  </div>
                </div>

                {/* Form fields */}
                <div className="grid content-start gap-4 lg:grid-cols-2">
                  <label className="space-y-2 lg:col-span-2">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Title</span>
                    <Input value={sheetForm.title} onChange={(e) => updateSheetForm("title", e.target.value)} />
                  </label>
                  <label className="space-y-2 lg:col-span-2">
                    <span className="text-xs font-medium uppercase text-muted-foreground">Summary</span>
                    <Textarea value={sheetForm.summary} onChange={(e) => updateSheetForm("summary", e.target.value)} className="min-h-28" />
                  </label>
                  <ComboboxField label="Category" value={sheetForm.taxonomyCategory} suggestions={knowledgeCategories} onChange={(v) => updateSheetForm("taxonomyCategory", v)} placeholder="API Reference" />
                  <SelectField label="Approval status" value={sheetForm.approvalStatus} options={approvalStatuses} onChange={(v) => updateSheetForm("approvalStatus", v as ApprovalStatus)} />
                  <ComboboxField label="Domain" value={sheetForm.domain} suggestions={facets?.domains ?? []} onChange={(v) => updateSheetForm("domain", v)} placeholder="Insurance" />
                  <ComboboxField label="Platform" value={sheetForm.platform} suggestions={facets?.platforms ?? []} onChange={(v) => updateSheetForm("platform", v)} placeholder="Guidewire" />
                  <label className="flex items-center gap-2 pt-4 text-sm font-medium">
                    <input type="checkbox" checked={sheetForm.needsReview} onChange={(e) => updateSheetForm("needsReview", e.target.checked)} className="h-4 w-4 rounded border-border" />
                    Needs metadata review
                  </label>
                  <div className="lg:col-span-2">
                    <TagInputField label="Tags" tags={parseTags(sheetForm.tags)} suggestions={allTags} onChange={(tags) => updateSheetForm("tags", tags.join(", "))} placeholder="Add a tag..." />
                  </div>
                  {selectedSheet.confidenceScore != null && (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 lg:col-span-2">
                      <div className="text-xs font-medium uppercase text-muted-foreground">AI Classification</div>
                      <div className="mt-2"><Badge tone="neutral">{Math.round(selectedSheet.confidenceScore * 100)}% confidence</Badge></div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
