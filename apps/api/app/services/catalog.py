from __future__ import annotations

import re
import shutil
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import String, cast, delete, func, or_, select, text, update
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.models.domain import (
    Collection,
    CollectionItem,
    KnowledgeAsset,
    SlideAsset,
    SourceDeck,
    SourceFile,
)
from app.schemas.domain import (
    AssetQuery,
    CatalogQuery,
    CollectionCreate,
    CollectionItemCreate,
    CollectionItemMove,
    CollectionUpdate,
    KnowledgeAssetQuery,
    KnowledgeAssetUpdate,
    SlideAssetUpdate,
    SourceDeckUpdate,
)
from app.services.ai import AiProvider
from app.services.metadata import MetadataService
from app.services.progress import ProgressTracker
from app.services.document_extraction import DocumentExtractionService
from app.services.slide_extraction import SlideExtractionService
from app.services.thumbnails import SlideThumbnailService


class CatalogService:
    def __init__(self, db: Session, ai_provider: AiProvider) -> None:
        self.db = db
        self.ai_provider = ai_provider
        self.extractor = SlideExtractionService()
        self.metadata_service = MetadataService(ai_provider)
        self.thumbnail_service = SlideThumbnailService()

    def ingest_deck(
        self,
        *,
        original_name: str,
        content_type: str | None,
        storage_path: Path,
        size_bytes: int,
        checksum: str,
        progress: ProgressTracker | None = None,
    ) -> tuple[SourceFile, SourceDeck, list[SlideAsset], list[str]]:
        if progress:
            progress.emit("extracting", progress=5, message="Extracting slide content")

        extracted_slides, notes = self.extractor.extract_deck(storage_path)
        slide_count = len(extracted_slides)

        if progress:
            progress.emit(
                "extracting",
                current=slide_count,
                total=slide_count,
                progress=15,
                message=f"Extracted {slide_count} slides",
            )

        source_file = SourceFile(
            original_name=original_name,
            content_type=content_type,
            storage_path=str(storage_path),
            size_bytes=size_bytes,
            checksum=checksum,
            processing_status="cataloged",
        )
        source_deck = SourceDeck(
            source_file=source_file,
            name=Path(original_name).stem,
            client_name=self._infer_client_name(
                original_name, extracted_slides[0].text if extracted_slides else ""
            ),
            deck_content_type=self._infer_deck_content_type(
                original_name, extracted_slides[0].text if extracted_slides else ""
            ),
            slide_count=slide_count,
        )
        self.db.add(source_file)
        self.db.add(source_deck)
        self.db.flush()

        if progress:
            progress.emit(
                "rendering",
                current=0,
                total=slide_count,
                progress=20,
                message="Rendering slide thumbnails",
            )

        def _on_render_progress(current: int, total: int) -> None:
            if progress:
                pct = 20 + int(35 * current / max(slide_count, 1))
                progress.emit(
                    "rendering",
                    current=current,
                    total=slide_count,
                    progress=pct,
                    message=f"Rendering slide {current} of {slide_count}",
                )

        thumbnail_paths, thumbnail_notes = self.thumbnail_service.render_pptx(
            deck_path=storage_path,
            deck_id=source_deck.id,
            expected_slide_count=slide_count,
            on_progress=_on_render_progress,
        )
        notes.extend(thumbnail_notes)

        if progress:
            progress.emit(
                "rendering",
                current=slide_count,
                total=slide_count,
                progress=55,
                message=f"Rendered {len(thumbnail_paths)} thumbnails",
            )
            progress.emit(
                "classifying",
                current=0,
                total=slide_count,
                progress=60,
                message="Classifying slide metadata",
            )

        metadata_items = self.metadata_service.classify_deck(
            extracted_slides,
            deck_name=source_deck.name,
            client_name=source_deck.client_name,
        )

        assets: list[SlideAsset] = []
        for extracted, metadata in zip(extracted_slides, metadata_items, strict=False):
            asset = SlideAsset(
                source_deck_id=source_deck.id,
                slide_number=extracted.slide_number,
                title=metadata.title,
                summary=metadata.summary,
                extracted_text=extracted.text,
                thumbnail_path=thumbnail_paths.get(extracted.slide_number)
                or extracted.thumbnail_path,
                taxonomy_category=metadata.taxonomy_category,
                slide_type=metadata.slide_type,
                solution_plan_layer=metadata.solution_plan_layer,
                section_context=metadata.section_context,
                confidence_score=metadata.confidence_score,
                classification_reason=metadata.classification_reason,
                needs_review=metadata.needs_review,
                proposal_archetype=metadata.proposal_archetype,
                domain=metadata.domain,
                platform=metadata.platform,
                tags=self._default_tags(
                    metadata.taxonomy_category,
                    metadata.proposal_archetype,
                    metadata.domain,
                    metadata.platform,
                    *metadata.tags,
                ),
                editability_score=metadata.editability_score,
            )
            self.db.add(asset)
            assets.append(asset)

        if progress:
            progress.emit(
                "classifying",
                current=slide_count,
                total=slide_count,
                progress=90,
                message="Saving to catalog",
            )

        self.db.commit()
        self.db.refresh(source_file)
        self.db.refresh(source_deck)
        for asset in assets:
            self.db.refresh(asset)

        if progress:
            progress.emit(
                "complete",
                current=slide_count,
                total=slide_count,
                progress=100,
                message=f"Cataloged {len(assets)} slides",
            )
            progress.complete()

        return source_file, source_deck, assets, notes

    def ingest_document(
        self,
        *,
        original_name: str,
        content_type: str | None,
        storage_path: Path,
        size_bytes: int,
        checksum: str,
        progress: ProgressTracker | None = None,
    ) -> tuple[SourceFile, list[KnowledgeAsset], list[str]]:
        if progress:
            progress.emit("extracting", progress=5, message="Extracting document content")

        doc_extractor = DocumentExtractionService()
        extracted_docs, notes = doc_extractor.extract(storage_path)
        total_docs = len(extracted_docs)

        if progress:
            progress.emit(
                "extracting",
                current=total_docs,
                total=total_docs,
                progress=40,
                message=f"Extracted {total_docs} {'sheet' if total_docs == 1 else 'sheets'}"
                if storage_path.suffix.lower() in (".xlsx", ".xls")
                else f"Extracted content ({total_docs} section{'s' if total_docs != 1 else ''})",
            )

        source_file = SourceFile(
            original_name=original_name,
            content_type=content_type,
            storage_path=str(storage_path),
            size_bytes=size_bytes,
            checksum=checksum,
            processing_status="cataloged",
        )
        self.db.add(source_file)
        self.db.flush()

        if progress:
            progress.emit("classifying", progress=60, message="Classifying document metadata")

        assets: list[KnowledgeAsset] = []
        for i, doc in enumerate(extracted_docs):
            metadata = self._classify_document(doc.text, original_name)
            asset = KnowledgeAsset(
                source_file_id=source_file.id,
                asset_kind=doc.asset_kind,
                title=doc.title,
                summary=metadata.get("summary", ""),
                extracted_text=doc.text,
                sheet_name=doc.sheet_name,
                row_count=doc.row_count,
                column_headers=doc.column_headers,
                sample_rows=doc.sample_rows,
                full_rows=doc.full_rows,
                page_count=doc.page_count,
                taxonomy_category=metadata.get("taxonomy_category"),
                domain=metadata.get("domain"),
                platform=metadata.get("platform"),
                tags=metadata.get("tags", []),
                confidence_score=metadata.get("confidence_score"),
                needs_review=True,
            )
            self.db.add(asset)
            assets.append(asset)
            if progress:
                progress.emit(
                    "classifying",
                    current=i + 1,
                    total=total_docs,
                    progress=60 + int(30 * (i + 1) / max(total_docs, 1)),
                    message=f"Processing {doc.title}",
                )

        self.db.commit()
        self.db.refresh(source_file)
        for asset in assets:
            self.db.refresh(asset)

        if progress:
            progress.emit(
                "complete",
                current=total_docs,
                total=total_docs,
                progress=100,
                message=f"Cataloged {len(assets)} knowledge asset{'s' if len(assets) != 1 else ''}",
            )
            progress.complete()

        return source_file, assets, notes

    def _classify_document(self, text: str, filename: str) -> dict:
        lower_text = (text + " " + filename).lower()
        category = None
        domain = None
        platform = None
        tags: list[str] = []
        confidence = 0.6

        api_keywords = ("api", "endpoint", "rest", "method", "get", "post", "put", "delete")
        if any(kw in lower_text for kw in api_keywords):
            category = "API Reference"
            confidence = 0.8

        doc_keywords = ("documentation", "guide", "manual", "reference", "handbook")
        if not category and any(kw in lower_text for kw in doc_keywords):
            category = "Platform Documentation"
            confidence = 0.7

        config_keywords = ("configuration", "config", "setup", "install", "deploy")
        if not category and any(kw in lower_text for kw in config_keywords):
            category = "Configuration Guide"
            confidence = 0.7

        bp_keywords = ("best practice", "recommendation", "guideline", "standard")
        if not category and any(kw in lower_text for kw in bp_keywords):
            category = "Best Practices"
            confidence = 0.7

        if not category:
            category = "Platform Documentation"
            confidence = 0.5

        gw_keywords = ("guidewire", "policycenter", "claimcenter", "billingcenter", "insuretech")
        if any(kw in lower_text for kw in gw_keywords):
            domain = "Insurance"
            platform = "Guidewire"
            if "policycenter" in lower_text:
                tags.append("PolicyCenter")
            if "claimcenter" in lower_text:
                tags.append("ClaimCenter")
            if "billingcenter" in lower_text:
                tags.append("BillingCenter")

        return {
            "summary": text[:200].strip() if text else "",
            "taxonomy_category": category,
            "domain": domain,
            "platform": platform,
            "tags": tags,
            "confidence_score": confidence,
        }

    def list_knowledge_assets(self, query: KnowledgeAssetQuery) -> tuple[list[KnowledgeAsset], int]:
        statement = select(KnowledgeAsset).options(selectinload(KnowledgeAsset.source_file))
        count_statement = select(func.count(KnowledgeAsset.id))
        filters = self._knowledge_asset_filters(query)
        for f in filters:
            statement = statement.where(f)
            count_statement = count_statement.where(f)
        statement = (
            statement.order_by(KnowledgeAsset.created_at.desc())
            .limit(query.limit)
            .offset(query.offset)
        )
        return list(self.db.scalars(statement).all()), int(self.db.scalar(count_statement) or 0)

    def get_knowledge_asset(self, asset_id: str) -> KnowledgeAsset | None:
        return self.db.get(KnowledgeAsset, asset_id)

    def update_knowledge_asset(
        self, asset_id: str, payload: KnowledgeAssetUpdate
    ) -> KnowledgeAsset | None:
        asset = self.db.get(KnowledgeAsset, asset_id)
        if not asset:
            return None
        update_data = payload.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(asset, key, value)
        asset.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(asset)
        return asset

    def delete_knowledge_asset(self, asset_id: str) -> bool:
        asset = self.db.get(KnowledgeAsset, asset_id)
        if not asset:
            return False
        self.db.delete(asset)
        self.db.commit()
        return True

    def _knowledge_asset_filters(self, query: KnowledgeAssetQuery) -> list:
        filters = []
        if not query.include_hidden:
            filters.append(KnowledgeAsset.hidden_from_gallery == False)  # noqa: E712
        if query.asset_kind:
            filters.append(KnowledgeAsset.asset_kind == query.asset_kind)
        if query.taxonomy_category:
            for cat in query.taxonomy_category.split(","):
                filters.append(KnowledgeAsset.taxonomy_category == cat.strip())
        if query.domain:
            filters.append(KnowledgeAsset.domain == query.domain)
        if query.platform:
            filters.append(KnowledgeAsset.platform == query.platform)
        if query.approval_status:
            filters.append(KnowledgeAsset.approval_status == query.approval_status)
        if query.query:
            term = f"%{query.query.strip().lower()}%"
            filters.append(
                or_(
                    func.lower(KnowledgeAsset.title).like(term),
                    func.lower(KnowledgeAsset.extracted_text).like(term),
                    func.lower(KnowledgeAsset.summary).like(term),
                )
            )
        return filters

    def list_assets(self, query: AssetQuery) -> tuple[list[SlideAsset], int]:
        statement = (
            select(SlideAsset).join(SourceDeck).options(selectinload(SlideAsset.source_deck))
        )
        count_statement = select(func.count(SlideAsset.id)).join(SourceDeck)
        filters = self._asset_filters(query)
        for item in filters:
            statement = statement.where(item)
            count_statement = count_statement.where(item)

        if query.query and self._is_postgres():
            rank_expr = text(
                "ts_rank(slide_assets.search_vector, plainto_tsquery('english', :q)) DESC"
            ).bindparams(q=query.query)
            statement = statement.order_by(rank_expr, SlideAsset.slide_number.asc())
        else:
            statement = statement.order_by(
                SourceDeck.created_at.desc(),
                SourceDeck.name.asc(),
                SlideAsset.slide_number.asc(),
            )

        statement = statement.limit(query.limit).offset(query.offset)
        return list(self.db.scalars(statement).all()), int(self.db.scalar(count_statement) or 0)

    def _is_postgres(self) -> bool:
        return self.db.bind.dialect.name == "postgresql" if self.db.bind else False

    def suggest_assets(self, query: str, limit: int = 10) -> list[dict[str, str]]:
        term = query.strip().lower()
        if len(term) < 2:
            return []

        prefix_like = f"{term}%"
        contains_like = f"%{term}%"
        suggestions: list[dict[str, str]] = []
        seen: set[tuple[str, str]] = set()

        def add(suggestion_type: str, label: str, value: str, action: str = "filter") -> None:
            key = (suggestion_type, value.strip().lower())
            if not value.strip() or key in seen or len(suggestions) >= limit:
                return
            seen.add(key)
            suggestions.append(
                {
                    "type": suggestion_type,
                    "label": label,
                    "value": value.strip(),
                    "action": action,
                }
            )

        filter_fields = [
            ("client", SourceDeck.client_name, "Client"),
            ("industry", SourceDeck.industry, "Industry"),
            ("platform", SourceDeck.platform, "Platform"),
            ("domain", SourceDeck.domain, "Domain"),
            ("category", SlideAsset.taxonomy_category, "Category"),
        ]
        for suggestion_type, column, prefix in filter_fields:
            prefix_rows = self.db.scalars(
                select(column)
                .where(column.is_not(None), func.lower(column).like(prefix_like))
                .distinct()
                .order_by(column.asc())
                .limit(3)
            ).all()
            contains_rows = self.db.scalars(
                select(column)
                .where(column.is_not(None), func.lower(column).like(contains_like))
                .distinct()
                .order_by(column.asc())
                .limit(3)
            ).all()
            for row in prefix_rows:
                if row:
                    add(suggestion_type, f"{prefix}: {row}", row, "filter")
            for row in contains_rows:
                if row:
                    add(suggestion_type, f"{prefix}: {row}", row, "filter")

        title_rows = self.db.scalars(
            select(SlideAsset.title)
            .where(func.lower(SlideAsset.title).like(contains_like))
            .distinct()
            .order_by(SlideAsset.title.asc())
            .limit(5)
        ).all()
        for row in title_rows:
            if row:
                add("slide", row, row, "search")

        return suggestions[:limit]

    def asset_facets(self) -> dict[str, list[str]]:
        def distinct_strings(column) -> list[str]:
            rows = self.db.scalars(
                select(column)
                .where(column.is_not(None), column != "")
                .distinct()
                .order_by(column.asc())
            ).all()
            return [str(row) for row in rows if row]

        return {
            "taxonomy_categories": distinct_strings(SlideAsset.taxonomy_category),
            "clients": distinct_strings(SourceDeck.client_name),
            "industries": distinct_strings(SourceDeck.industry),
            "platforms": distinct_strings(SourceDeck.platform),
            "domains": distinct_strings(SourceDeck.domain),
            "archetypes": distinct_strings(SourceDeck.proposal_archetype),
            "offerings": distinct_strings(SourceDeck.offering),
            "slide_types": distinct_strings(SlideAsset.slide_type),
            "section_contexts": distinct_strings(SlideAsset.section_context),
        }

    def get_asset(self, asset_id: str) -> SlideAsset | None:
        statement = (
            select(SlideAsset)
            .where(SlideAsset.id == asset_id)
            .options(selectinload(SlideAsset.source_deck))
        )
        return self.db.scalars(statement).first()

    def get_deck(self, deck_id: str) -> SourceDeck | None:
        statement = (
            select(SourceDeck)
            .where(SourceDeck.id == deck_id)
            .options(selectinload(SourceDeck.slides))
        )
        return self.db.scalars(statement).first()

    def update_deck_metadata(self, deck_id: str, payload: SourceDeckUpdate) -> SourceDeck | None:
        deck = self.get_deck(deck_id)
        if deck is None:
            return None

        updates = payload.model_dump(exclude_unset=True)
        previous_approval_status = deck.approval_status
        for key, value in updates.items():
            if key == "approval_status" and value is not None:
                value = getattr(value, "value", value)
            if isinstance(value, str):
                value = value.strip() or None
            setattr(deck, key, value)
        deck.updated_at = datetime.now(UTC)

        approval_status_changed = False
        if "approval_status" in updates:
            new_status = getattr(deck.approval_status, "value", deck.approval_status)
            old_status = getattr(previous_approval_status, "value", previous_approval_status)
            approval_status_changed = new_status != old_status

        self._apply_deck_defaults_to_slides(
            deck, updates, approval_status_changed=approval_status_changed
        )
        self.db.commit()
        self.db.refresh(deck)
        return deck

    def delete_deck(self, deck_id: str) -> bool:
        statement = (
            select(SourceDeck)
            .where(SourceDeck.id == deck_id)
            .options(
                selectinload(SourceDeck.source_file),
                selectinload(SourceDeck.slides),
            )
        )
        deck = self.db.scalars(statement).first()
        if deck is None:
            return False

        source_file = deck.source_file
        slide_ids = [slide.id for slide in deck.slides]
        if slide_ids:
            self.db.execute(
                update(Collection)
                .where(Collection.preview_slide_asset_id.in_(slide_ids))
                .values(preview_slide_asset_id=None, updated_at=datetime.now(UTC))
            )
            self.db.execute(
                delete(CollectionItem).where(CollectionItem.slide_asset_id.in_(slide_ids))
            )
            self.db.execute(delete(SlideAsset).where(SlideAsset.id.in_(slide_ids)))

        self.db.delete(deck)
        self.db.flush()

        if source_file is not None:
            remaining_decks = self.db.scalar(
                select(func.count(SourceDeck.id)).where(SourceDeck.source_file_id == source_file.id)
            )
            if not remaining_decks:
                self.db.delete(source_file)

        self.db.commit()

        self._delete_deck_files(deck_id, source_file)
        return True

    def update_asset_metadata(self, asset_id: str, payload: SlideAssetUpdate) -> SlideAsset | None:
        asset = self.get_asset(asset_id)
        if asset is None:
            return None

        updates = payload.model_dump(exclude_unset=True)
        for key, value in updates.items():
            if key in {"approval_status", "editability_score"} and value is not None:
                value = getattr(value, "value", value)
            if key == "tags" and value is not None:
                value = self._normalize_tags(value)
            setattr(asset, key, value)
        asset.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(asset)
        return asset

    def list_upload_history(self) -> list[tuple[SourceFile, SourceDeck | None]]:
        statement = (
            select(SourceFile, SourceDeck)
            .outerjoin(SourceDeck, SourceDeck.source_file_id == SourceFile.id)
            .order_by(SourceFile.created_at.desc())
        )
        return list(self.db.execute(statement).all())

    def list_catalogs(
        self, query: CatalogQuery
    ) -> tuple[list[tuple[SourceDeck, SourceFile, list[str]]], int]:
        statement = (
            select(SourceDeck)
            .join(SourceFile, SourceDeck.source_file_id == SourceFile.id)
            .options(selectinload(SourceDeck.slides), selectinload(SourceDeck.source_file))
        )
        count_statement = select(func.count(SourceDeck.id)).join(
            SourceFile, SourceDeck.source_file_id == SourceFile.id
        )
        filters = self._catalog_filters(query)
        for item in filters:
            statement = statement.where(item)
            count_statement = count_statement.where(item)

        statement = (
            statement.order_by(SourceDeck.created_at.desc()).limit(query.limit).offset(query.offset)
        )
        decks = list(self.db.scalars(statement).unique().all())
        total = int(self.db.scalar(count_statement) or 0)
        summaries: list[tuple[SourceDeck, SourceFile, list[str]]] = []
        for deck in decks:
            source_file = deck.source_file
            if source_file is None:
                continue
            summaries.append((deck, source_file, self._preview_thumbnails(deck)))
        return summaries, total

    def get_catalog(self, deck_id: str) -> SourceDeck | None:
        statement = (
            select(SourceDeck)
            .where(SourceDeck.id == deck_id)
            .options(
                selectinload(SourceDeck.slides),
                selectinload(SourceDeck.source_file),
            )
        )
        return self.db.scalars(statement).first()

    def resolve_original_file(self, deck_id: str) -> tuple[Path, SourceFile] | None:
        deck = self.get_catalog(deck_id)
        if deck is None or deck.source_file is None:
            return None

        source_file = deck.source_file
        source_path = Path(source_file.storage_path)
        if not source_path.is_absolute():
            source_path = Path.cwd() / source_path
        if not source_path.exists():
            return None
        return source_path, source_file

    @staticmethod
    def _delete_deck_files(deck_id: str, source_file: SourceFile | None) -> None:
        if source_file is not None:
            source_path = Path(source_file.storage_path)
            if not source_path.is_absolute():
                source_path = Path.cwd() / source_path
            try:
                source_path.unlink(missing_ok=True)
            except OSError:
                pass

        thumbnail_dir = settings.storage_root / "thumbnails" / deck_id
        try:
            shutil.rmtree(thumbnail_dir, ignore_errors=True)
        except OSError:
            pass

    def create_collection(self, payload: CollectionCreate) -> Collection:
        collection = Collection(
            name=payload.name,
            description=payload.description,
            pursuit_id=payload.pursuit_id,
        )
        self.db.add(collection)
        self.db.commit()
        self.db.refresh(collection)
        return collection

    def list_collections(self) -> list[Collection]:
        statement = select(Collection).options(
            selectinload(Collection.items)
            .selectinload(CollectionItem.slide_asset)
            .selectinload(SlideAsset.source_deck)
        )
        return list(
            self.db.scalars(statement.order_by(Collection.updated_at.desc())).unique().all()
        )

    def get_collection(self, collection_id: str) -> Collection | None:
        statement = (
            select(Collection)
            .where(Collection.id == collection_id)
            .options(
                selectinload(Collection.items)
                .selectinload(CollectionItem.slide_asset)
                .selectinload(SlideAsset.source_deck)
            )
        )
        return self.db.scalars(statement).unique().first()

    def update_collection(self, collection_id: str, payload: CollectionUpdate) -> Collection | None:
        collection = self.get_collection(collection_id)
        if collection is None:
            return None

        updates = payload.model_dump(exclude_unset=True)
        if "preview_slide_asset_id" in updates and updates["preview_slide_asset_id"] is not None:
            preview_slide_asset_id = updates["preview_slide_asset_id"]
            if not any(item.slide_asset_id == preview_slide_asset_id for item in collection.items):
                return None

        for key, value in updates.items():
            if isinstance(value, str):
                value = value.strip() or None
            setattr(collection, key, value)

        collection.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(collection)
        return self.get_collection(collection_id)

    def delete_collection(self, collection_id: str) -> bool:
        collection = self.db.get(Collection, collection_id)
        if collection is None:
            return False

        self.db.execute(delete(CollectionItem).where(CollectionItem.collection_id == collection_id))
        self.db.delete(collection)
        self.db.commit()
        return True

    def add_collection_item(
        self, collection_id: str, payload: CollectionItemCreate
    ) -> CollectionItem | None:
        collection = self.get_collection(collection_id)
        slide_asset = self.get_asset(payload.slide_asset_id)
        if collection is None or slide_asset is None:
            return None

        existing = self.db.scalar(
            select(CollectionItem).where(
                CollectionItem.collection_id == collection_id,
                CollectionItem.slide_asset_id == payload.slide_asset_id,
            )
        )
        if existing:
            if collection.preview_slide_asset_id is None:
                collection.preview_slide_asset_id = existing.slide_asset_id
                collection.updated_at = datetime.now(UTC)
                self.db.commit()
            return existing

        position = payload.position or len(collection.items) + 1
        item = CollectionItem(
            collection_id=collection_id,
            slide_asset_id=payload.slide_asset_id,
            position=position,
            notes=payload.notes,
        )
        self.db.add(item)
        slide_asset.reuse_count += 1
        if collection.preview_slide_asset_id is None:
            collection.preview_slide_asset_id = payload.slide_asset_id
        collection.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(item)
        return item

    def move_collection_item(
        self, collection_id: str, item_id: str, payload: CollectionItemMove
    ) -> CollectionItem | None:
        item = self.db.scalar(
            select(CollectionItem).where(
                CollectionItem.collection_id == collection_id,
                CollectionItem.id == item_id,
            )
        )
        if item is None:
            return None
        item.position = payload.position
        collection = self.db.get(Collection, collection_id)
        if collection is not None:
            collection.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(item)
        return item

    def reorder_collection_items(
        self, collection_id: str, item_ids: list[str]
    ) -> Collection | None:
        collection = self.get_collection(collection_id)
        if collection is None:
            return None

        existing_ids = {item.id for item in collection.items}
        if len(item_ids) != len(existing_ids) or set(item_ids) != existing_ids:
            return None

        items_by_id = {item.id: item for item in collection.items}
        for position, item_id in enumerate(item_ids, start=1):
            items_by_id[item_id].position = position

        collection.updated_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(collection)
        return collection

    def remove_collection_item(self, collection_id: str, item_id: str) -> bool:
        collection = self.get_collection(collection_id)
        if collection is None:
            return False
        item = next((current for current in collection.items if current.id == item_id), None)
        if item is None:
            return False

        if collection.preview_slide_asset_id == item.slide_asset_id:
            remaining_items = sorted(
                [current for current in collection.items if current.id != item_id],
                key=lambda current: current.position,
            )
            collection.preview_slide_asset_id = (
                remaining_items[0].slide_asset_id if remaining_items else None
            )
        collection.updated_at = datetime.now(UTC)
        self.db.delete(item)
        self.db.commit()
        return True

    def _catalog_filters(self, query: CatalogQuery) -> list:
        filters = []
        if query.query:
            like = f"%{query.query.lower()}%"
            filters.append(
                or_(
                    func.lower(SourceDeck.name).like(like),
                    func.lower(SourceDeck.client_name).like(like),
                    func.lower(SourceDeck.deck_content_type).like(like),
                    func.lower(SourceDeck.industry).like(like),
                    func.lower(SourceDeck.domain).like(like),
                    func.lower(SourceDeck.platform).like(like),
                    func.lower(SourceDeck.proposal_archetype).like(like),
                    func.lower(SourceDeck.offering).like(like),
                    func.lower(SourceDeck.implementation_context).like(like),
                    func.lower(SourceDeck.reusable_evidence_type).like(like),
                    func.lower(SourceFile.original_name).like(like),
                )
            )
        if query.client_name:
            filters.append(func.lower(SourceDeck.client_name) == query.client_name.lower())
        if query.deck_content_type:
            filters.append(SourceDeck.deck_content_type == query.deck_content_type)
        if query.industry:
            filters.append(SourceDeck.industry == query.industry)
        if query.domain:
            filters.append(SourceDeck.domain == query.domain)
        if query.platform:
            filters.append(SourceDeck.platform == query.platform)
        if query.approval_status:
            approval_status = getattr(query.approval_status, "value", query.approval_status)
            filters.append(SourceDeck.approval_status == approval_status)
        return filters

    @staticmethod
    def _preview_thumbnails(deck: SourceDeck, limit: int = 3) -> list[str]:
        ordered_slides = sorted(deck.slides, key=lambda slide: slide.slide_number)
        paths: list[str] = []
        for slide in ordered_slides:
            if slide.thumbnail_path:
                paths.append(slide.thumbnail_path)
            if len(paths) >= limit:
                break
        return paths

    def _asset_filters(self, query: AssetQuery) -> list:
        filters = []
        if query.query:
            if self._is_postgres():
                fts_clause = text(
                    "(slide_assets.search_vector @@ plainto_tsquery('english', :q)"
                    " OR source_decks.search_vector @@ plainto_tsquery('english', :q))"
                ).bindparams(q=query.query)
                filters.append(fts_clause)
            else:
                like = f"%{query.query.lower()}%"
                filters.append(
                    or_(
                        func.lower(SlideAsset.title).like(like),
                        func.lower(SlideAsset.summary).like(like),
                        func.lower(SlideAsset.extracted_text).like(like),
                        func.lower(SlideAsset.taxonomy_category).like(like),
                        func.lower(SlideAsset.slide_type).like(like),
                        func.lower(SlideAsset.solution_plan_layer).like(like),
                        func.lower(SlideAsset.section_context).like(like),
                        func.lower(SlideAsset.classification_reason).like(like),
                        func.lower(cast(SlideAsset.tags, String)).like(like),
                        func.lower(SourceDeck.name).like(like),
                        func.lower(SourceDeck.client_name).like(like),
                        func.lower(SourceDeck.deck_content_type).like(like),
                        func.lower(SourceDeck.industry).like(like),
                        func.lower(SourceDeck.domain).like(like),
                        func.lower(SourceDeck.platform).like(like),
                        func.lower(SourceDeck.proposal_archetype).like(like),
                        func.lower(SourceDeck.offering).like(like),
                        func.lower(SourceDeck.implementation_context).like(like),
                        func.lower(SourceDeck.reusable_evidence_type).like(like),
                    )
                )

        def _multi_filter(column, value: str | None):
            if not value:
                return
            values = [v.strip() for v in value.split(",") if v.strip()]
            if len(values) == 1:
                filters.append(column == values[0])
            elif values:
                filters.append(column.in_(values))

        _multi_filter(SlideAsset.taxonomy_category, query.taxonomy_category)
        _multi_filter(SlideAsset.slide_type, query.slide_type)
        _multi_filter(SlideAsset.solution_plan_layer, query.solution_plan_layer)
        _multi_filter(SlideAsset.proposal_archetype, query.proposal_archetype)
        _multi_filter(SourceDeck.domain, query.domain)
        _multi_filter(SourceDeck.platform, query.platform)
        _multi_filter(SourceDeck.client_name, query.client_name)
        _multi_filter(SourceDeck.industry, query.industry)
        if query.needs_review is not None:
            filters.append(SlideAsset.needs_review == query.needs_review)
        if query.approval_status:
            approval_status = getattr(query.approval_status, "value", query.approval_status)
            filters.append(SlideAsset.approval_status == approval_status)
        if not query.include_hidden:
            filters.append(SlideAsset.hidden_from_gallery.is_(False))
        return filters

    @staticmethod
    def _default_tags(*values: str | None) -> list[str]:
        tags: list[str] = []
        for value in values:
            if not value:
                continue
            tags.extend(CatalogService._expanded_metadata_tags(value))
        return CatalogService._normalize_tags(tags)

    @staticmethod
    def _apply_deck_defaults_to_slides(
        deck: SourceDeck,
        updated_fields: dict,
        *,
        approval_status_changed: bool = False,
    ) -> None:
        now = datetime.now(UTC)

        if approval_status_changed:
            deck_status = getattr(deck.approval_status, "value", deck.approval_status)
            for slide in deck.slides:
                slide.approval_status = deck_status
                slide.updated_at = now

        inherited_fields = {
            "proposal_archetype": deck.proposal_archetype,
            "domain": deck.domain,
            "platform": deck.platform,
        }
        changed_inherited_fields = set(updated_fields).intersection(inherited_fields)
        if not changed_inherited_fields:
            return

        for slide in deck.slides:
            for field_name in changed_inherited_fields:
                default_value = inherited_fields[field_name]
                if not getattr(slide, field_name):
                    setattr(slide, field_name, default_value)
            slide.updated_at = now

    @staticmethod
    def _expanded_metadata_tags(value: str) -> list[str]:
        synonyms = {
            "Title slide": ["Title slide", "Cover slide", "Opening slide"],
            "Executive summary": ["Executive summary", "Overview", "Win theme"],
            "Delivery plan": ["Delivery plan", "Roadmap", "Timeline", "Implementation plan"],
            "Commercials": ["Commercials", "Pricing", "Fees", "Commercial offer"],
            "Assumptions": ["Assumptions", "Dependencies", "Clarifications"],
            "Closing / legal": ["Closing / legal", "Closing slide", "Legal disclaimer"],
            "Section divider": ["Section divider", "Divider slide", "Section opener"],
            "Solution architecture": [
                "Solution architecture",
                "Technical architecture",
                "Platform architecture",
            ],
            "Credentials": ["Credentials", "Case study", "Proof point"],
        }
        return synonyms.get(value, [value])

    @staticmethod
    def _infer_client_name(original_name: str, first_slide_text: str) -> str | None:
        candidates = [
            Path(original_name).stem,
            CatalogService._first_non_empty_line(first_slide_text),
        ]
        stop_terms = {
            "claimcenter",
            "cc",
            "upgrade",
            "rfp",
            "response",
            "proposal",
            "presentation",
            "deck",
            "revised",
            "final",
        }

        for candidate in candidates:
            cleaned = CatalogService._remove_internal_prefix(candidate)
            tokens = [
                token
                for token in re.split(r"[\s_\-]+", cleaned)
                if token and token.lower() not in {"pwc", "pricewaterhousecoopers"}
            ]
            client_tokens: list[str] = []
            for token in tokens:
                normalized = re.sub(r"[^a-zA-Z0-9&]", "", token).lower()
                if not normalized:
                    continue
                if normalized in stop_terms:
                    break
                client_tokens.append(token)
                if len(client_tokens) >= 3:
                    break
            if client_tokens:
                return " ".join(
                    CatalogService._format_client_token(token) for token in client_tokens
                )
        return None

    @staticmethod
    def _first_non_empty_line(value: str) -> str:
        for line in value.splitlines():
            stripped = line.strip()
            if stripped:
                return stripped
        return ""

    @staticmethod
    def _remove_internal_prefix(value: str) -> str:
        return re.sub(
            r"^(pwc|pricewaterhousecoopers)\s*[-_:]\s*", "", value.strip(), flags=re.IGNORECASE
        )

    @staticmethod
    def _format_client_token(value: str) -> str:
        if value.isupper() and len(value) > 3:
            return value.title()
        return value

    @staticmethod
    def _infer_deck_content_type(original_name: str, first_slide_text: str) -> str:
        haystack = f"{original_name} {first_slide_text}".lower()
        if any(
            term in haystack for term in ("brand guideline", "brand guidelines", "visual identity")
        ):
            return "Brand guidelines deck"
        if any(term in haystack for term in ("case study", "client story", "success story")):
            return "Case study deck"
        if any(term in haystack for term in ("qualifications", "quals", "credentials")):
            return "Qualifications / quals deck"
        if any(term in haystack for term in ("template", "proposal shell")):
            return "Template / proposal shell deck"
        if any(term in haystack for term in ("capabilities", "capability")):
            return "Credentials or capabilities deck"
        return "Past client proposal deck"

    @staticmethod
    def _normalize_tags(values: list[str]) -> list[str]:
        normalized: list[str] = []
        seen: set[str] = set()
        for value in values:
            tag = " ".join(value.strip().split())
            if not tag:
                continue
            key = tag.lower()
            if key in seen:
                continue
            normalized.append(tag)
            seen.add(key)
        return normalized
