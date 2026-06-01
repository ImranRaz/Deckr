from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.models.domain import ApprovalStatus, EditabilityScore


def to_camel(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(part.capitalize() for part in parts[1:])


class DeckrModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        from_attributes=True,
        populate_by_name=True,
        use_enum_values=True,
    )


class SlideAssetRead(DeckrModel):
    id: str
    source_deck_id: str
    source_deck_name: str | None = None
    source_deck_client_name: str | None = None
    slide_number: int
    title: str
    summary: str
    extracted_text: str
    thumbnail_path: str | None = None
    taxonomy_category: str | None = None
    slide_type: str | None = None
    solution_plan_layer: str | None = None
    section_context: str | None = None
    confidence_score: float | None = None
    classification_reason: str | None = None
    needs_review: bool = False
    hidden_from_gallery: bool = False
    proposal_archetype: str | None = None
    domain: str | None = None
    platform: str | None = None
    tags: list[str] = Field(default_factory=list)
    editability_score: EditabilityScore
    approval_status: ApprovalStatus
    reuse_count: int = 0
    created_at: datetime
    updated_at: datetime


class SlideAssetUpdate(DeckrModel):
    title: str | None = None
    summary: str | None = None
    taxonomy_category: str | None = None
    slide_type: str | None = None
    solution_plan_layer: str | None = None
    section_context: str | None = None
    confidence_score: float | None = None
    classification_reason: str | None = None
    needs_review: bool | None = None
    hidden_from_gallery: bool | None = None
    proposal_archetype: str | None = None
    domain: str | None = None
    platform: str | None = None
    tags: list[str] | None = None
    editability_score: EditabilityScore | None = None
    approval_status: ApprovalStatus | None = None


class SlideAssetList(DeckrModel):
    items: list[SlideAssetRead]
    total: int


class SearchSuggestionRead(DeckrModel):
    type: str
    label: str
    value: str
    action: str = "filter"


class SearchSuggestResponse(DeckrModel):
    items: list[SearchSuggestionRead]


class AssetFacetsRead(DeckrModel):
    taxonomy_categories: list[str] = Field(default_factory=list)
    clients: list[str] = Field(default_factory=list)
    industries: list[str] = Field(default_factory=list)
    platforms: list[str] = Field(default_factory=list)
    domains: list[str] = Field(default_factory=list)
    archetypes: list[str] = Field(default_factory=list)
    offerings: list[str] = Field(default_factory=list)
    slide_types: list[str] = Field(default_factory=list)
    section_contexts: list[str] = Field(default_factory=list)


class KnowledgeAssetRead(DeckrModel):
    id: str
    source_file_id: str
    asset_kind: str
    title: str
    summary: str
    extracted_text: str
    sheet_name: str | None = None
    row_count: int | None = None
    column_headers: list[str] | None = None
    sample_rows: list[list[str]] | None = None
    full_rows: list[list[str]] | None = None
    page_count: int | None = None
    taxonomy_category: str | None = None
    domain: str | None = None
    platform: str | None = None
    tags: list[str] = Field(default_factory=list)
    approval_status: ApprovalStatus = ApprovalStatus.DRAFT
    confidence_score: float | None = None
    needs_review: bool = False
    hidden_from_gallery: bool = False
    original_filename: str | None = None
    created_at: datetime
    updated_at: datetime


class KnowledgeAssetUpdate(DeckrModel):
    title: str | None = None
    summary: str | None = None
    taxonomy_category: str | None = None
    domain: str | None = None
    platform: str | None = None
    tags: list[str] | None = None
    approval_status: ApprovalStatus | None = None
    needs_review: bool | None = None
    hidden_from_gallery: bool | None = None


class KnowledgeAssetList(DeckrModel):
    items: list[KnowledgeAssetRead]
    total: int


class KnowledgeAssetQuery(DeckrModel):
    query: str | None = None
    asset_kind: str | None = None
    taxonomy_category: str | None = None
    domain: str | None = None
    platform: str | None = None
    approval_status: ApprovalStatus | None = None
    include_hidden: bool = False
    limit: int = Field(default=40, ge=1, le=250)
    offset: int = Field(default=0, ge=0)


class AssetQuery(DeckrModel):
    query: str | None = None
    include_hidden: bool = False
    taxonomy_category: str | None = None
    slide_type: str | None = None
    solution_plan_layer: str | None = None
    needs_review: bool | None = None
    proposal_archetype: str | None = None
    domain: str | None = None
    platform: str | None = None
    client_name: str | None = None
    industry: str | None = None
    approval_status: ApprovalStatus | None = None
    limit: int = Field(default=40, ge=1, le=250)
    offset: int = Field(default=0, ge=0)


class SearchRequest(AssetQuery):
    mode: str = "hybrid"


class SearchResponse(DeckrModel):
    items: list[SlideAssetRead]
    total: int
    mode: str
    semantic_ready: bool = False


class SourceDeckRead(DeckrModel):
    id: str
    source_file_id: str
    name: str
    client_name: str | None = None
    deck_content_type: str | None = None
    industry: str | None = None
    domain: str | None = None
    platform: str | None = None
    proposal_archetype: str | None = None
    offering: str | None = None
    implementation_context: str | None = None
    reusable_evidence_type: str | None = None
    confidentiality: str | None = None
    approval_status: ApprovalStatus = ApprovalStatus.DRAFT
    slide_count: int
    created_at: datetime
    updated_at: datetime


class SourceDeckUpdate(DeckrModel):
    name: str | None = None
    client_name: str | None = None
    deck_content_type: str | None = None
    industry: str | None = None
    domain: str | None = None
    platform: str | None = None
    proposal_archetype: str | None = None
    offering: str | None = None
    implementation_context: str | None = None
    reusable_evidence_type: str | None = None
    confidentiality: str | None = None
    approval_status: ApprovalStatus | None = None


class UploadHistoryRead(DeckrModel):
    source_file_id: str
    source_deck_id: str | None = None
    client_name: str | None = None
    deck_name: str | None = None
    deck_content_type: str | None = None
    industry: str | None = None
    domain: str | None = None
    platform: str | None = None
    proposal_archetype: str | None = None
    offering: str | None = None
    implementation_context: str | None = None
    reusable_evidence_type: str | None = None
    confidentiality: str | None = None
    approval_status: ApprovalStatus | None = None
    original_name: str
    content_type: str | None = None
    processing_status: str
    storage_path: str
    size_bytes: int
    slide_count: int = 0
    created_at: datetime


class DeckUploadResponse(DeckrModel):
    source_file_id: str
    source_deck: SourceDeckRead
    slides: list[SlideAssetRead]
    processing_notes: list[str] = Field(default_factory=list)


class CollectionCreate(DeckrModel):
    name: str
    description: str = ""
    pursuit_id: str | None = None


class CollectionUpdate(DeckrModel):
    name: str | None = None
    description: str | None = None
    preview_slide_asset_id: str | None = None


class CollectionItemCreate(DeckrModel):
    slide_asset_id: str
    position: int | None = None
    notes: str = ""


class CollectionItemMove(DeckrModel):
    position: int = Field(ge=1)


class CollectionItemsReorder(DeckrModel):
    item_ids: list[str] = Field(min_length=1)


class CollectionItemRead(DeckrModel):
    id: str
    collection_id: str
    slide_asset_id: str
    position: int
    notes: str = ""
    slide_asset: SlideAssetRead | None = None
    created_at: datetime


class CollectionRead(DeckrModel):
    id: str
    name: str
    description: str = ""
    pursuit_id: str | None = None
    preview_slide_asset_id: str | None = None
    items: list[CollectionItemRead] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class ExportRequest(DeckrModel):
    collection_id: str | None = None
    asset_ids: list[str] = Field(default_factory=list)
    file_name: str = "deckr-export.pptx"


class RebasedExportRequest(DeckrModel):
    collection_id: str | None = None
    asset_ids: list[str] = Field(default_factory=list)
    file_name: str = "deckr-branded-export.pptx"
    overall_template_id: str | None = None
    graphic_template_id: str | None = None


class BrandTemplateRead(DeckrModel):
    id: str
    name: str
    description: str = ""
    role: str
    storage_path: str
    is_active: bool
    layout_count: int
    slide_width_emu: int
    slide_height_emu: int
    created_at: datetime
    updated_at: datetime


class PursuitCreate(DeckrModel):
    name: str
    client_name: str
    stage: str = "Intake"
    due_date: datetime | None = None


class RequirementRead(DeckrModel):
    id: str
    pursuit_id: str
    label: str
    description: str
    priority: str
    status: str
    created_at: datetime


class ClarificationQuestionRead(DeckrModel):
    id: str
    pursuit_id: str
    question: str
    rationale: str
    status: str
    created_at: datetime


class StoryboardSlideRead(DeckrModel):
    id: str
    storyboard_id: str
    slide_asset_id: str | None = None
    position: int
    title: str
    intent: str
    speaker_notes: str


class StoryboardRead(DeckrModel):
    id: str
    pursuit_id: str
    name: str
    narrative: str
    slides: list[StoryboardSlideRead] = Field(default_factory=list)
    created_at: datetime


class PursuitRead(DeckrModel):
    id: str
    name: str
    client_name: str
    stage: str
    due_date: datetime | None = None
    rfp_brief: str = ""
    requirements: list[RequirementRead] = Field(default_factory=list)
    questions: list[ClarificationQuestionRead] = Field(default_factory=list)
    storyboards: list[StoryboardRead] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class RfpUploadResponse(DeckrModel):
    pursuit: PursuitRead
    brief: str
    clarification_questions: list[ClarificationQuestionRead]
    requirements: list[RequirementRead]
    processing_notes: list[str] = Field(default_factory=list)


class StoryboardRequest(DeckrModel):
    title: str = "Proposal storyboard"
    target_slide_count: int = Field(default=10, ge=3, le=40)
    context: dict[str, Any] = Field(default_factory=dict)


class AmendmentRequest(DeckrModel):
    title: str
    content: str


class CatalogQuery(DeckrModel):
    query: str | None = None
    client_name: str | None = None
    deck_content_type: str | None = None
    industry: str | None = None
    domain: str | None = None
    platform: str | None = None
    approval_status: ApprovalStatus | None = None
    limit: int = Field(default=100, ge=1, le=250)
    offset: int = Field(default=0, ge=0)


class CatalogSummaryRead(DeckrModel):
    id: str
    source_file_id: str
    name: str
    client_name: str | None = None
    deck_content_type: str | None = None
    industry: str | None = None
    domain: str | None = None
    platform: str | None = None
    proposal_archetype: str | None = None
    offering: str | None = None
    implementation_context: str | None = None
    reusable_evidence_type: str | None = None
    confidentiality: str | None = None
    approval_status: ApprovalStatus = ApprovalStatus.DRAFT
    slide_count: int
    preview_thumbnail_path: str | None = None
    preview_slide_thumbnails: list[str] = Field(default_factory=list)
    original_name: str
    content_type: str | None = None
    size_bytes: int = 0
    created_at: datetime
    updated_at: datetime


class CatalogListRead(DeckrModel):
    items: list[CatalogSummaryRead]
    total: int


class CatalogDetailRead(DeckrModel):
    catalog: CatalogSummaryRead
    slides: list[SlideAssetRead]
