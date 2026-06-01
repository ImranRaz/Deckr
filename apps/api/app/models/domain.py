from __future__ import annotations

from datetime import UTC, datetime
from enum import Enum
from uuid import uuid4

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def uuid_string() -> str:
    return str(uuid4())


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class ApprovalStatus(str, Enum):
    DRAFT = "Draft"
    APPROVED = "Approved"
    RESTRICTED = "Restricted"
    RETIRED = "Retired"


class EditabilityScore(str, Enum):
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"
    STATIC = "Static"


class SourceFile(Base):
    __tablename__ = "source_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    original_name: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str | None] = mapped_column(String(160))
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    checksum: Mapped[str | None] = mapped_column(String(128))
    processing_status: Mapped[str] = mapped_column(String(64), default="uploaded")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    decks: Mapped[list[SourceDeck]] = relationship(back_populates="source_file")
    knowledge_assets: Mapped[list[KnowledgeAsset]] = relationship(back_populates="source_file")


class SourceDeck(Base):
    __tablename__ = "source_decks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    source_file_id: Mapped[str] = mapped_column(ForeignKey("source_files.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    client_name: Mapped[str | None] = mapped_column(String(255))
    deck_content_type: Mapped[str | None] = mapped_column(String(120))
    industry: Mapped[str | None] = mapped_column(String(120))
    domain: Mapped[str | None] = mapped_column(String(120))
    platform: Mapped[str | None] = mapped_column(String(120))
    proposal_archetype: Mapped[str | None] = mapped_column(String(120))
    offering: Mapped[str | None] = mapped_column(String(160))
    implementation_context: Mapped[str | None] = mapped_column(Text)
    reusable_evidence_type: Mapped[str | None] = mapped_column(String(120))
    confidentiality: Mapped[str | None] = mapped_column(String(80))
    approval_status: Mapped[str] = mapped_column(String(32), default=ApprovalStatus.DRAFT.value)
    slide_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    source_file: Mapped[SourceFile] = relationship(back_populates="decks")
    slides: Mapped[list[SlideAsset]] = relationship(back_populates="source_deck")


class SlideAsset(Base):
    __tablename__ = "slide_assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    source_deck_id: Mapped[str] = mapped_column(ForeignKey("source_decks.id"), nullable=False)
    slide_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="")
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    thumbnail_path: Mapped[str | None] = mapped_column(String(512))
    taxonomy_category: Mapped[str | None] = mapped_column(String(120))
    slide_type: Mapped[str | None] = mapped_column(String(80))
    solution_plan_layer: Mapped[str | None] = mapped_column(String(160))
    section_context: Mapped[str | None] = mapped_column(String(255))
    confidence_score: Mapped[float | None] = mapped_column(Float)
    classification_reason: Mapped[str | None] = mapped_column(Text)
    needs_review: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    hidden_from_gallery: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    proposal_archetype: Mapped[str | None] = mapped_column(String(120))
    domain: Mapped[str | None] = mapped_column(String(120))
    platform: Mapped[str | None] = mapped_column(String(120))
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    editability_score: Mapped[str] = mapped_column(
        String(32), default=EditabilityScore.MEDIUM.value
    )
    approval_status: Mapped[str] = mapped_column(String(32), default=ApprovalStatus.DRAFT.value)
    reuse_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    source_deck: Mapped[SourceDeck] = relationship(back_populates="slides")
    collection_items: Mapped[list[CollectionItem]] = relationship(back_populates="slide_asset")

    @property
    def source_deck_name(self) -> str | None:
        return self.source_deck.name if self.source_deck else None

    @property
    def source_deck_client_name(self) -> str | None:
        return self.source_deck.client_name if self.source_deck else None


class KnowledgeAsset(Base):
    __tablename__ = "knowledge_assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    source_file_id: Mapped[str] = mapped_column(ForeignKey("source_files.id"), nullable=False)
    asset_kind: Mapped[str] = mapped_column(String(64), nullable=False, default="document")
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="")
    extracted_text: Mapped[str] = mapped_column(Text, default="")

    sheet_name: Mapped[str | None] = mapped_column(String(255))
    row_count: Mapped[int | None] = mapped_column(Integer)
    column_headers: Mapped[list | None] = mapped_column(JSON)
    sample_rows: Mapped[list | None] = mapped_column(JSON)
    full_rows: Mapped[list | None] = mapped_column(JSON)

    page_count: Mapped[int | None] = mapped_column(Integer)

    taxonomy_category: Mapped[str | None] = mapped_column(String(120))
    domain: Mapped[str | None] = mapped_column(String(120))
    platform: Mapped[str | None] = mapped_column(String(120))
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    approval_status: Mapped[str] = mapped_column(String(32), default=ApprovalStatus.DRAFT.value)
    confidence_score: Mapped[float | None] = mapped_column(Float)
    needs_review: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    hidden_from_gallery: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    source_file: Mapped[SourceFile] = relationship(back_populates="knowledge_assets")

    @property
    def original_filename(self) -> str | None:
        return self.source_file.original_name if self.source_file else None


class SlideTemplate(Base):
    __tablename__ = "slide_templates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    layout_key: Mapped[str] = mapped_column(String(120), nullable=False)
    thumbnail_path: Mapped[str | None] = mapped_column(String(512))
    proposal_archetype: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class BrandTemplate(Base):
    __tablename__ = "brand_templates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="overall")
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    layout_count: Mapped[int] = mapped_column(Integer, default=0)
    slide_width_emu: Mapped[int] = mapped_column(Integer, default=12192000)
    slide_height_emu: Mapped[int] = mapped_column(Integer, default=6858000)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ProposalArchetype(Base):
    __tablename__ = "proposal_archetypes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    description: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Pursuit(Base):
    __tablename__ = "pursuits"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    client_name: Mapped[str] = mapped_column(String(255), nullable=False)
    stage: Mapped[str] = mapped_column(String(80), default="Intake")
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    rfp_brief: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    requirements: Mapped[list[Requirement]] = relationship(back_populates="pursuit")
    questions: Mapped[list[ClarificationQuestion]] = relationship(back_populates="pursuit")
    storyboards: Mapped[list[Storyboard]] = relationship(back_populates="pursuit")


class Requirement(Base):
    __tablename__ = "requirements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    pursuit_id: Mapped[str] = mapped_column(ForeignKey("pursuits.id"), nullable=False)
    label: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(String(32), default="Medium")
    status: Mapped[str] = mapped_column(String(64), default="Open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pursuit: Mapped[Pursuit] = relationship(back_populates="requirements")


class ClarificationQuestion(Base):
    __tablename__ = "clarification_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    pursuit_id: Mapped[str] = mapped_column(ForeignKey("pursuits.id"), nullable=False)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(64), default="Draft")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pursuit: Mapped[Pursuit] = relationship(back_populates="questions")


class Storyboard(Base):
    __tablename__ = "storyboards"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    pursuit_id: Mapped[str] = mapped_column(ForeignKey("pursuits.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    narrative: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    pursuit: Mapped[Pursuit] = relationship(back_populates="storyboards")
    slides: Mapped[list[StoryboardSlide]] = relationship(back_populates="storyboard")


class StoryboardSlide(Base):
    __tablename__ = "storyboard_slides"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    storyboard_id: Mapped[str] = mapped_column(ForeignKey("storyboards.id"), nullable=False)
    slide_asset_id: Mapped[str | None] = mapped_column(ForeignKey("slide_assets.id"))
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    intent: Mapped[str] = mapped_column(Text, default="")
    speaker_notes: Mapped[str] = mapped_column(Text, default="")

    storyboard: Mapped[Storyboard] = relationship(back_populates="slides")


class Collection(Base):
    __tablename__ = "collections"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    pursuit_id: Mapped[str | None] = mapped_column(ForeignKey("pursuits.id"))
    preview_slide_asset_id: Mapped[str | None] = mapped_column(ForeignKey("slide_assets.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    items: Mapped[list[CollectionItem]] = relationship(back_populates="collection")


class CollectionItem(Base):
    __tablename__ = "collection_items"
    __table_args__ = (
        UniqueConstraint("collection_id", "slide_asset_id", name="uq_collection_slide"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    collection_id: Mapped[str] = mapped_column(ForeignKey("collections.id"), nullable=False)
    slide_asset_id: Mapped[str] = mapped_column(ForeignKey("slide_assets.id"), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    fit_score: Mapped[float | None] = mapped_column(Float)
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    collection: Mapped[Collection] = relationship(back_populates="items")
    slide_asset: Mapped[SlideAsset] = relationship(back_populates="collection_items")
