from __future__ import annotations

from app.models.domain import Collection, CollectionItem, SlideAsset, SourceDeck, SourceFile
from app.schemas.domain import CatalogDetailRead, CatalogSummaryRead, CollectionItemRead, CollectionRead, SlideAssetRead


def serialize_slide_asset(asset: SlideAsset, *, include_content: bool = False) -> SlideAssetRead:
    payload = SlideAssetRead.model_validate(asset)
    visible_tags = _visible_metadata_tags(asset.tags or [])
    effective_updates = {}
    if asset.source_deck:
        effective_updates = {
            "proposal_archetype": asset.proposal_archetype or asset.source_deck.proposal_archetype,
            "domain": asset.domain or asset.source_deck.domain,
            "platform": asset.platform or asset.source_deck.platform,
        }
        payload = payload.model_copy(update=effective_updates)
    if include_content:
        return payload.model_copy(update={**effective_updates, "tags": visible_tags})

    label = asset.taxonomy_category or "Cataloged slide"
    return payload.model_copy(
        update={
            **effective_updates,
            "tags": visible_tags,
            "title": label,
            "summary": "",
            "extracted_text": "",
        }
    )


def serialize_collection(collection: Collection) -> CollectionRead:
    payload = CollectionRead.model_validate(collection)
    return payload.model_copy(
        update={
            "items": [
                serialize_collection_item(item)
                for item in sorted(collection.items, key=lambda item: item.position)
            ],
        }
    )


def serialize_collection_item(item: CollectionItem) -> CollectionItemRead:
    payload = CollectionItemRead.model_validate(item)
    return payload.model_copy(
        update={
            "slide_asset": serialize_slide_asset(item.slide_asset) if item.slide_asset else None,
        }
    )


def serialize_catalog_summary(
    deck: SourceDeck,
    source_file: SourceFile,
    preview_paths: list[str],
) -> CatalogSummaryRead:
    preview_thumbnail_path = preview_paths[0] if preview_paths else None
    return CatalogSummaryRead(
        id=deck.id,
        source_file_id=deck.source_file_id,
        name=deck.name,
        client_name=deck.client_name,
        deck_content_type=deck.deck_content_type,
        industry=deck.industry,
        domain=deck.domain,
        platform=deck.platform,
        proposal_archetype=deck.proposal_archetype,
        offering=deck.offering,
        implementation_context=deck.implementation_context,
        reusable_evidence_type=deck.reusable_evidence_type,
        confidentiality=deck.confidentiality,
        approval_status=deck.approval_status,
        slide_count=deck.slide_count,
        preview_thumbnail_path=preview_thumbnail_path,
        preview_slide_thumbnails=preview_paths,
        original_name=source_file.original_name,
        content_type=source_file.content_type,
        size_bytes=source_file.size_bytes,
        created_at=deck.created_at,
        updated_at=deck.updated_at,
    )


def serialize_catalog_detail(
    deck: SourceDeck,
    source_file: SourceFile,
    preview_paths: list[str],
    *,
    include_content: bool = False,
) -> CatalogDetailRead:
    ordered_slides = sorted(deck.slides, key=lambda slide: slide.slide_number)
    return CatalogDetailRead(
        catalog=serialize_catalog_summary(deck, source_file, preview_paths),
        slides=[serialize_slide_asset(slide, include_content=include_content) for slide in ordered_slides],
    )


def _visible_metadata_tags(tags: list[str]) -> list[str]:
    return [
        tag
        for tag in tags
        if not tag.strip().lower().startswith("reason:")
    ]
