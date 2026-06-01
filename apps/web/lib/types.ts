export type ApprovalStatus = "Draft" | "Approved" | "Restricted" | "Retired";
export type EditabilityScore = "High" | "Medium" | "Low" | "Static";
export type DeckApprovalStatus = ApprovalStatus;

export type SearchSuggestion = {
  type: string;
  label: string;
  value: string;
  action: "filter" | "search";
};

export type AssetFacets = {
  taxonomyCategories: string[];
  clients: string[];
  industries: string[];
  platforms: string[];
  domains: string[];
  archetypes: string[];
  offerings: string[];
  slideTypes: string[];
  sectionContexts: string[];
};

export type SlideAsset = {
  id: string;
  sourceDeckId: string;
  sourceDeckName?: string | null;
  sourceDeckClientName?: string | null;
  slideNumber: number;
  title: string;
  summary: string;
  extractedText: string;
  thumbnailPath?: string | null;
  taxonomyCategory?: string | null;
  slideType?: string | null;
  solutionPlanLayer?: string | null;
  sectionContext?: string | null;
  confidenceScore?: number | null;
  classificationReason?: string | null;
  needsReview: boolean;
  hiddenFromGallery: boolean;
  proposalArchetype?: string | null;
  domain?: string | null;
  platform?: string | null;
  tags: string[];
  editabilityScore: EditabilityScore;
  approvalStatus: ApprovalStatus;
  reuseCount: number;
  createdAt: string;
  updatedAt: string;
};

export type UploadRecord = {
  id: string;
  fileName: string;
  status: "Cataloged" | "Processing" | "Needs review";
  slideCount: number;
  uploadedAt: string;
};

export type Collection = {
  id: string;
  name: string;
  description: string;
  assetIds: string[];
  updatedAt: string;
};

export type CollectionItem = {
  id: string;
  collectionId: string;
  slideAssetId: string;
  position: number;
  notes: string;
  slideAsset?: SlideAsset | null;
  createdAt: string;
};

export type ApiCollection = {
  id: string;
  name: string;
  description: string;
  pursuitId?: string | null;
  previewSlideAssetId?: string | null;
  items: CollectionItem[];
  createdAt: string;
  updatedAt: string;
};

export type UploadHistory = {
  sourceFileId: string;
  sourceDeckId?: string | null;
  clientName?: string | null;
  deckName?: string | null;
  deckContentType?: string | null;
  industry?: string | null;
  domain?: string | null;
  platform?: string | null;
  proposalArchetype?: string | null;
  offering?: string | null;
  implementationContext?: string | null;
  reusableEvidenceType?: string | null;
  confidentiality?: string | null;
  approvalStatus?: DeckApprovalStatus | null;
  originalName: string;
  contentType?: string | null;
  processingStatus: string;
  storagePath: string;
  sizeBytes: number;
  slideCount: number;
  createdAt: string;
};

export type SourceDeck = {
  id: string;
  sourceFileId: string;
  name: string;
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
  approvalStatus: ApprovalStatus;
  slideCount: number;
  createdAt: string;
  updatedAt: string;
};

export type Pursuit = {
  id: string;
  name: string;
  clientName: string;
  stage: string;
  dueDate?: string | null;
  rfpBrief: string;
  requirements?: unknown[];
  questions?: unknown[];
  storyboards?: unknown[];
  questionCount?: number;
  storyboardSlideCount?: number;
};

export type Template = {
  id: string;
  name: string;
  archetype: string;
  status: ApprovalStatus;
};

export type BrandTemplate = {
  id: string;
  name: string;
  description: string;
  role: "overall" | "graphic";
  isActive: boolean;
  layoutCount: number;
  slideWidthEmu: number;
  slideHeightEmu: number;
  createdAt: string;
  updatedAt: string;
};

export type CatalogSummary = {
  id: string;
  sourceFileId: string;
  name: string;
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
  approvalStatus: ApprovalStatus;
  slideCount: number;
  previewThumbnailPath?: string | null;
  previewSlideThumbnails: string[];
  originalName: string;
  contentType?: string | null;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
};

export type CatalogDetail = {
  catalog: CatalogSummary;
  slides: SlideAsset[];
};

export type KnowledgeAssetKind = "document" | "spreadsheet" | "reference_data";

export type KnowledgeAsset = {
  id: string;
  sourceFileId: string;
  assetKind: KnowledgeAssetKind;
  title: string;
  summary: string;
  extractedText: string;
  sheetName?: string | null;
  rowCount?: number | null;
  columnHeaders?: string[] | null;
  sampleRows?: string[][] | null;
  fullRows?: string[][] | null;
  pageCount?: number | null;
  taxonomyCategory?: string | null;
  domain?: string | null;
  platform?: string | null;
  tags: string[];
  approvalStatus: ApprovalStatus;
  confidenceScore?: number | null;
  needsReview: boolean;
  hiddenFromGallery: boolean;
  originalFilename?: string | null;
  createdAt: string;
  updatedAt: string;
};
