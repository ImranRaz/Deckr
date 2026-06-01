from __future__ import annotations

import json
import mimetypes
import threading
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sse_starlette.sse import EventSourceResponse

from app.api.deps import get_catalog_service
from app.schemas.domain import (
    KnowledgeAssetList,
    KnowledgeAssetQuery,
    KnowledgeAssetRead,
    KnowledgeAssetUpdate,
)
from app.services.catalog import CatalogService
from app.services.progress import create_tracker, get_tracker, remove_tracker
from app.services.storage import LocalStorage

router = APIRouter()

ALLOWED_DOC_EXTENSIONS = (".xlsx", ".xls", ".pdf", ".docx", ".txt")


def _validate_document_file(filename: str | None) -> str:
    if not filename:
        raise HTTPException(status_code=400, detail="A filename is required.")
    suffix = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if suffix not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Accepted: {', '.join(ALLOWED_DOC_EXTENSIONS)}",
        )
    return suffix


@router.post(
    "/upload", response_model=list[KnowledgeAssetRead], status_code=status.HTTP_201_CREATED
)
async def upload_document(
    file: UploadFile = File(...),
    catalog: CatalogService = Depends(get_catalog_service),
) -> list[KnowledgeAssetRead]:
    _validate_document_file(file.filename)

    storage_path, size_bytes, checksum = await LocalStorage().save_upload(file, "documents")
    _source_file, assets, _notes = catalog.ingest_document(
        original_name=file.filename or "unknown",
        content_type=file.content_type,
        storage_path=storage_path,
        size_bytes=size_bytes,
        checksum=checksum,
    )
    return assets


@router.post("/upload/async", status_code=status.HTTP_202_ACCEPTED)
async def upload_document_async(
    file: UploadFile = File(...),
) -> dict:
    """Upload a document with background processing. Returns a task_id for SSE progress."""
    _validate_document_file(file.filename)

    storage_path, size_bytes, checksum = await LocalStorage().save_upload(file, "documents")
    task_id = str(uuid4())
    tracker = create_tracker(task_id)
    tracker.emit("uploading", progress=2, message="File saved, starting processing")

    def _process() -> None:
        from app.db.session import SessionLocal
        from app.services.ai import get_ai_provider

        db = SessionLocal()
        try:
            ai = get_ai_provider()
            catalog = CatalogService(db, ai)
            catalog.ingest_document(
                original_name=file.filename or "unknown",
                content_type=file.content_type,
                storage_path=storage_path,
                size_bytes=size_bytes,
                checksum=checksum,
                progress=tracker,
            )
        except Exception as exc:
            tracker.emit("error", progress=0, message=str(exc))
            tracker.complete()
        finally:
            db.close()

    thread = threading.Thread(target=_process, daemon=True)
    thread.start()

    return {"task_id": task_id}


@router.get("/progress/{task_id}")
async def document_progress(task_id: str):
    """SSE stream of processing progress for an async document upload."""
    tracker = get_tracker(task_id)
    if tracker is None:
        raise HTTPException(status_code=404, detail="Task not found.")

    async def event_generator():
        async for event in tracker.stream():
            data = json.dumps(
                {
                    "stage": event.stage,
                    "current": event.current,
                    "total": event.total,
                    "progress": event.progress,
                    "message": event.message,
                }
            )
            yield {"event": "progress", "data": data}
        remove_tracker(task_id)

    return EventSourceResponse(event_generator())


@router.get("", response_model=KnowledgeAssetList)
def list_knowledge_assets(
    query: str | None = None,
    asset_kind: str | None = None,
    taxonomy_category: str | None = None,
    domain: str | None = None,
    platform: str | None = None,
    approval_status: str | None = None,
    include_hidden: bool = False,
    limit: int = Query(default=40, ge=1, le=250),
    offset: int = Query(default=0, ge=0),
    catalog: CatalogService = Depends(get_catalog_service),
) -> KnowledgeAssetList:
    q = KnowledgeAssetQuery(
        query=query,
        asset_kind=asset_kind,
        taxonomy_category=taxonomy_category,
        domain=domain,
        platform=platform,
        approval_status=approval_status,
        include_hidden=include_hidden,
        limit=limit,
        offset=offset,
    )
    items, total = catalog.list_knowledge_assets(q)
    return KnowledgeAssetList(items=items, total=total)


@router.get("/{asset_id}", response_model=KnowledgeAssetRead)
def get_knowledge_asset(
    asset_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> KnowledgeAssetRead:
    asset = catalog.get_knowledge_asset(asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Knowledge asset not found.")
    return asset


@router.patch("/{asset_id}", response_model=KnowledgeAssetRead)
def update_knowledge_asset(
    asset_id: str,
    payload: KnowledgeAssetUpdate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> KnowledgeAssetRead:
    asset = catalog.update_knowledge_asset(asset_id, payload)
    if not asset:
        raise HTTPException(status_code=404, detail="Knowledge asset not found.")
    return asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_knowledge_asset(
    asset_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
):
    deleted = catalog.delete_knowledge_asset(asset_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Knowledge asset not found.")


@router.get("/file/{source_file_id}/download", response_class=FileResponse)
def download_document_file(
    source_file_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> FileResponse:
    from app.models.domain import SourceFile

    source_file = catalog.db.get(SourceFile, source_file_id)
    if not source_file:
        raise HTTPException(status_code=404, detail="Source file not found.")
    source_path = Path(source_file.storage_path)
    if not source_path.exists():
        raise HTTPException(status_code=404, detail="Original file not found on disk.")
    media_type = source_file.content_type
    if not media_type:
        media_type, _ = mimetypes.guess_type(source_file.original_name)
    return FileResponse(
        path=source_path,
        media_type=media_type or "application/octet-stream",
        filename=source_file.original_name,
    )
