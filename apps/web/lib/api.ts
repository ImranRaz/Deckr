import type {
  ApiCollection,
  AssetFacets,
  CatalogDetail,
  CatalogSummary,
  KnowledgeAsset,
  Pursuit,
  SearchSuggestion,
  SlideAsset,
  SourceDeck,
  UploadHistory
} from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return apiUrl(path);
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(apiUrl(path), {
    ...init,
    headers
  });
  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function fetchAssets(params?: {
  query?: string;
  taxonomyCategory?: string;
  slideType?: string;
  solutionPlanLayer?: string;
  proposalArchetype?: string;
  domain?: string;
  platform?: string;
  clientName?: string;
  industry?: string;
  approvalStatus?: string;
  needsReview?: boolean;
  includeContent?: boolean;
  includeHidden?: boolean;
  limit?: number;
  offset?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params?.query?.trim()) searchParams.set("query", params.query.trim());
  if (params?.taxonomyCategory) searchParams.set("taxonomy_category", params.taxonomyCategory);
  if (params?.slideType) searchParams.set("slide_type", params.slideType);
  if (params?.solutionPlanLayer) searchParams.set("solution_plan_layer", params.solutionPlanLayer);
  if (params?.proposalArchetype) searchParams.set("proposal_archetype", params.proposalArchetype);
  if (params?.domain) searchParams.set("domain", params.domain);
  if (params?.platform) searchParams.set("platform", params.platform);
  if (params?.clientName) searchParams.set("client_name", params.clientName);
  if (params?.industry) searchParams.set("industry", params.industry);
  if (params?.approvalStatus && params.approvalStatus !== "All") {
    searchParams.set("approval_status", params.approvalStatus);
  }
  if (params?.needsReview != null) searchParams.set("needs_review", String(params.needsReview));
  if (params?.includeContent) searchParams.set("include_content", "true");
  if (params?.includeHidden) searchParams.set("include_hidden", "true");
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));
  const queryString = searchParams.toString();
  return apiJson<{ items: SlideAsset[]; total: number }>(`/api/assets${queryString ? `?${queryString}` : ""}`);
}

export async function fetchAssetFacets() {
  return apiJson<AssetFacets>("/api/assets/facets");
}

export async function fetchAssetSuggestions(query: string, limit = 10) {
  const searchParams = new URLSearchParams();
  searchParams.set("q", query);
  searchParams.set("limit", String(limit));
  return apiJson<{ items: SearchSuggestion[] }>(`/api/assets/suggest?${searchParams.toString()}`);
}

export async function fetchAsset(assetId: string) {
  return apiJson<SlideAsset>(`/api/assets/${assetId}`);
}

export async function updateAssetMetadata(
  assetId: string,
  payload: Partial<
    Pick<
      SlideAsset,
      | "title"
      | "summary"
      | "taxonomyCategory"
      | "slideType"
      | "solutionPlanLayer"
      | "sectionContext"
      | "confidenceScore"
      | "classificationReason"
      | "needsReview"
      | "hiddenFromGallery"
      | "proposalArchetype"
      | "domain"
      | "platform"
      | "tags"
      | "editabilityScore"
      | "approvalStatus"
    >
  >
) {
  return apiJson<SlideAsset>(`/api/assets/${assetId}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export async function searchAssets(payload: {
  query: string;
  taxonomyCategory?: string;
  approvalStatus?: string;
  limit?: number;
}) {
  return apiJson<{ items: SlideAsset[]; total: number; mode: string; semanticReady: boolean }>(
    "/api/search",
    {
      method: "POST",
      body: JSON.stringify({
        query: payload.query,
        taxonomyCategory: payload.taxonomyCategory === "All" ? undefined : payload.taxonomyCategory,
        approvalStatus: payload.approvalStatus === "All" ? undefined : payload.approvalStatus,
        limit: payload.limit ?? 40,
        mode: "hybrid"
      })
    }
  );
}

export async function fetchCollections() {
  return apiJson<ApiCollection[]>("/api/collections");
}

export async function createCollection(payload: { name: string; description?: string }) {
  return apiJson<ApiCollection>("/api/collections", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function updateCollection(collectionId: string, payload: Partial<Pick<ApiCollection, "name" | "description" | "previewSlideAssetId">>) {
  return apiJson<ApiCollection>(`/api/collections/${collectionId}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export async function deleteCollection(collectionId: string) {
  const response = await fetch(apiUrl(`/api/collections/${collectionId}`), {
    method: "DELETE"
  });
  if (!response.ok) {
    throw new Error(`Delete collection failed with status ${response.status}`);
  }
}

export async function addCollectionItem(collectionId: string, slideAssetId: string, position?: number) {
  return apiJson(`/api/collections/${collectionId}/items`, {
    method: "POST",
    body: JSON.stringify({ slideAssetId, position })
  });
}

export async function removeCollectionItem(collectionId: string, itemId: string) {
  const response = await fetch(apiUrl(`/api/collections/${collectionId}/items/${itemId}`), {
    method: "DELETE"
  });
  if (!response.ok) {
    throw new Error(`Remove failed with status ${response.status}`);
  }
}

export async function reorderCollectionItems(collectionId: string, itemIds: string[]) {
  return apiJson<ApiCollection>(`/api/collections/${collectionId}/items/reorder`, {
    method: "PUT",
    body: JSON.stringify({ itemIds })
  });
}

export async function fetchUploadHistory() {
  return apiJson<UploadHistory[]>("/api/upload/decks");
}

export async function fetchCatalogs(params?: {
  query?: string;
  clientName?: string;
  deckContentType?: string;
  industry?: string;
  domain?: string;
  platform?: string;
  approvalStatus?: string;
  limit?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params?.query) searchParams.set("query", params.query);
  if (params?.clientName) searchParams.set("client_name", params.clientName);
  if (params?.deckContentType) searchParams.set("deck_content_type", params.deckContentType);
  if (params?.industry) searchParams.set("industry", params.industry);
  if (params?.domain) searchParams.set("domain", params.domain);
  if (params?.platform) searchParams.set("platform", params.platform);
  if (params?.approvalStatus && params.approvalStatus !== "All") {
    searchParams.set("approval_status", params.approvalStatus);
  }
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const queryString = searchParams.toString();
  return apiJson<{ items: CatalogSummary[]; total: number }>(
    `/api/catalogs${queryString ? `?${queryString}` : ""}`
  );
}

export async function fetchCatalog(deckId: string, includeContent = false) {
  const searchParams = new URLSearchParams();
  if (includeContent) searchParams.set("include_content", "true");
  const queryString = searchParams.toString();
  return apiJson<CatalogDetail>(`/api/catalogs/${deckId}${queryString ? `?${queryString}` : ""}`);
}

export async function downloadCatalog(deckId: string, fileName?: string) {
  const response = await fetch(apiUrl(`/api/catalogs/${deckId}/download`));
  if (!response.ok) {
    throw new Error(`Download failed with status ${response.status}`);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition");
  const resolvedName =
    fileName ??
    disposition?.match(/filename="?([^"]+)"?/)?.[1] ??
    disposition?.match(/filename\*=UTF-8''([^;]+)/)?.[1] ??
    "catalog-download.pptx";
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = decodeURIComponent(resolvedName);
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function updateSourceDeckMetadata(
  deckId: string,
  payload: Partial<
    Pick<
      SourceDeck,
      | "name"
      | "clientName"
      | "deckContentType"
      | "industry"
      | "domain"
      | "platform"
      | "proposalArchetype"
      | "offering"
      | "implementationContext"
      | "reusableEvidenceType"
      | "confidentiality"
      | "approvalStatus"
    >
  >
) {
  return apiJson<SourceDeck>(`/api/upload/decks/${deckId}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export async function deleteSourceDeck(deckId: string) {
  const response = await fetch(apiUrl(`/api/upload/decks/${deckId}`), {
    method: "DELETE"
  });
  if (!response.ok) {
    throw new Error(`Delete deck failed with status ${response.status}`);
  }
}

export async function fetchPursuits() {
  return apiJson<Pursuit[]>("/api/pursuits");
}

export async function fetchPursuit(pursuitId: string) {
  return apiJson<Pursuit>(`/api/pursuits/${pursuitId}`);
}

export async function uploadDeck(file: File) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(apiUrl("/api/upload/deck"), {
    method: "POST",
    body
  });
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`);
  }
  return response.json() as Promise<{ slides?: unknown[] }>;
}

export async function uploadDeckAsync(file: File): Promise<{ task_id: string }> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(apiUrl("/api/upload/deck/async"), {
    method: "POST",
    body
  });
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`);
  }
  return response.json() as Promise<{ task_id: string }>;
}

export async function fetchKnowledgeAssets(params?: {
  query?: string;
  assetKind?: string;
  taxonomyCategory?: string;
  domain?: string;
  platform?: string;
  approvalStatus?: string;
  includeHidden?: boolean;
  limit?: number;
  offset?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params?.query?.trim()) searchParams.set("query", params.query.trim());
  if (params?.assetKind) searchParams.set("asset_kind", params.assetKind);
  if (params?.taxonomyCategory) searchParams.set("taxonomy_category", params.taxonomyCategory);
  if (params?.domain) searchParams.set("domain", params.domain);
  if (params?.platform) searchParams.set("platform", params.platform);
  if (params?.approvalStatus && params.approvalStatus !== "All") {
    searchParams.set("approval_status", params.approvalStatus);
  }
  if (params?.includeHidden) searchParams.set("include_hidden", "true");
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));
  const queryString = searchParams.toString();
  return apiJson<{ items: KnowledgeAsset[]; total: number }>(
    `/api/knowledge-assets${queryString ? `?${queryString}` : ""}`
  );
}

export async function fetchKnowledgeAsset(assetId: string) {
  return apiJson<KnowledgeAsset>(`/api/knowledge-assets/${assetId}`);
}

export async function updateKnowledgeAsset(
  assetId: string,
  payload: Partial<
    Pick<
      KnowledgeAsset,
      "title" | "summary" | "taxonomyCategory" | "domain" | "platform" | "tags" | "approvalStatus" | "needsReview" | "hiddenFromGallery"
    >
  >
) {
  return apiJson<KnowledgeAsset>(`/api/knowledge-assets/${assetId}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export async function deleteKnowledgeAsset(assetId: string) {
  const response = await fetch(apiUrl(`/api/knowledge-assets/${assetId}`), {
    method: "DELETE"
  });
  if (!response.ok) {
    throw new Error(`Delete knowledge asset failed with status ${response.status}`);
  }
}

export async function uploadDocument(file: File) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(apiUrl("/api/knowledge-assets/upload"), {
    method: "POST",
    body
  });
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`);
  }
  return response.json() as Promise<KnowledgeAsset[]>;
}

export async function uploadDocumentAsync(file: File): Promise<{ task_id: string }> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(apiUrl("/api/knowledge-assets/upload/async"), {
    method: "POST",
    body
  });
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}`);
  }
  return response.json() as Promise<{ task_id: string }>;
}

export async function exportPptx(payload: {
  collectionId?: string;
  assetIds: string[];
  fileName: string;
}) {
  const response = await fetch(apiUrl("/api/export/pptx"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`Export failed with status ${response.status}`);
  }
  return response.blob();
}

export async function exportPptxRebased(payload: {
  collectionId?: string;
  assetIds: string[];
  fileName: string;
  overallTemplateId?: string;
  graphicTemplateId?: string;
}) {
  const response = await fetch(apiUrl("/api/export/pptx/rebased"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Export failed with status ${response.status}`);
  }
  return response.blob();
}

export async function fetchBrandTemplates() {
  const response = await fetch(apiUrl("/api/templates"));
  if (!response.ok) throw new Error("Failed to fetch templates");
  return response.json() as Promise<import("./types").BrandTemplate[]>;
}

export async function uploadBrandTemplate(file: File, name: string, role: "overall" | "graphic") {
  const body = new FormData();
  body.append("file", file);
  body.append("name", name);
  body.append("role", role);
  const response = await fetch(apiUrl("/api/templates/upload"), { method: "POST", body });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Template upload failed with status ${response.status}`);
  }
  return response.json() as Promise<import("./types").BrandTemplate>;
}

export async function activateBrandTemplate(templateId: string) {
  const response = await fetch(apiUrl(`/api/templates/${templateId}/activate`), {
    method: "PATCH"
  });
  if (!response.ok) throw new Error("Failed to activate template");
  return response.json() as Promise<import("./types").BrandTemplate>;
}

export async function deleteBrandTemplate(templateId: string) {
  const response = await fetch(apiUrl(`/api/templates/${templateId}`), {
    method: "DELETE"
  });
  if (!response.ok) throw new Error("Failed to delete template");
}
