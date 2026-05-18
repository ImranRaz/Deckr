from __future__ import annotations

import mimetypes

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse

from app.api.deps import get_catalog_service
from app.api.serializers import serialize_catalog_detail, serialize_catalog_summary
from app.schemas.domain import CatalogDetailRead, CatalogListRead, CatalogQuery
from app.services.catalog import CatalogService

router = APIRouter()


@router.get("", response_model=CatalogListRead)
def list_catalogs(
    query: str | None = Query(default=None),
    client_name: str | None = Query(default=None),
    deck_content_type: str | None = Query(default=None),
    industry: str | None = Query(default=None),
    domain: str | None = Query(default=None),
    platform: str | None = Query(default=None),
    approval_status: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=250),
    offset: int = Query(default=0, ge=0),
    catalog: CatalogService = Depends(get_catalog_service),
) -> CatalogListRead:
    catalog_query = CatalogQuery(
        query=query,
        client_name=client_name,
        deck_content_type=deck_content_type,
        industry=industry,
        domain=domain,
        platform=platform,
        approval_status=approval_status,
        limit=limit,
        offset=offset,
    )
    items, total = catalog.list_catalogs(catalog_query)
    return CatalogListRead(
        items=[serialize_catalog_summary(deck, source_file, preview_paths) for deck, source_file, preview_paths in items],
        total=total,
    )


@router.get("/{deck_id}", response_model=CatalogDetailRead)
def get_catalog(
    deck_id: str,
    include_content: bool = Query(default=False),
    catalog: CatalogService = Depends(get_catalog_service),
) -> CatalogDetailRead:
    deck = catalog.get_catalog(deck_id)
    if deck is None or deck.source_file is None:
        raise HTTPException(status_code=404, detail="Catalog not found.")
    preview_paths = catalog._preview_thumbnails(deck)
    return serialize_catalog_detail(deck, deck.source_file, preview_paths, include_content=include_content)


@router.get("/{deck_id}/download", response_class=FileResponse)
def download_catalog(
    deck_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> FileResponse:
    resolved = catalog.resolve_original_file(deck_id)
    if resolved is None:
        raise HTTPException(status_code=404, detail="Original catalog file not found.")

    source_path, source_file = resolved
    media_type = source_file.content_type
    if not media_type:
        media_type, _ = mimetypes.guess_type(source_file.original_name)
    return FileResponse(
        path=source_path,
        media_type=media_type or "application/octet-stream",
        filename=source_file.original_name,
    )
