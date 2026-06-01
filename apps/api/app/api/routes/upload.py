from __future__ import annotations

import json
import threading
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sse_starlette.sse import EventSourceResponse

from app.api.deps import get_catalog_service
from app.schemas.domain import (
    DeckUploadResponse,
    SourceDeckRead,
    SourceDeckUpdate,
    UploadHistoryRead,
)
from app.services.catalog import CatalogService
from app.services.progress import create_tracker, get_tracker, remove_tracker
from app.services.storage import LocalStorage

router = APIRouter()


@router.get("/decks", response_model=list[UploadHistoryRead])
def list_uploaded_decks(
    catalog: CatalogService = Depends(get_catalog_service),
) -> list[UploadHistoryRead]:
    uploads = []
    for source_file, source_deck in catalog.list_upload_history():
        uploads.append(
            UploadHistoryRead(
                source_file_id=source_file.id,
                source_deck_id=source_deck.id if source_deck else None,
                client_name=source_deck.client_name if source_deck else None,
                deck_name=source_deck.name if source_deck else None,
                deck_content_type=source_deck.deck_content_type if source_deck else None,
                industry=source_deck.industry if source_deck else None,
                domain=source_deck.domain if source_deck else None,
                platform=source_deck.platform if source_deck else None,
                proposal_archetype=source_deck.proposal_archetype if source_deck else None,
                offering=source_deck.offering if source_deck else None,
                implementation_context=source_deck.implementation_context if source_deck else None,
                reusable_evidence_type=source_deck.reusable_evidence_type if source_deck else None,
                confidentiality=source_deck.confidentiality if source_deck else None,
                approval_status=source_deck.approval_status if source_deck else None,
                original_name=source_file.original_name,
                content_type=source_file.content_type,
                processing_status=source_file.processing_status,
                storage_path=source_file.storage_path,
                size_bytes=source_file.size_bytes,
                slide_count=source_deck.slide_count if source_deck else 0,
                created_at=source_file.created_at,
            )
        )
    return uploads


@router.patch("/decks/{deck_id}", response_model=SourceDeckRead)
def update_uploaded_deck(
    deck_id: str,
    payload: SourceDeckUpdate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> SourceDeckRead:
    deck = catalog.update_deck_metadata(deck_id, payload)
    if deck is None:
        raise HTTPException(status_code=404, detail="Source deck not found.")
    return deck


@router.delete("/decks/{deck_id}", status_code=status.HTTP_204_NO_CONTENT, response_model=None)
def delete_uploaded_deck(
    deck_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
):
    deleted = catalog.delete_deck(deck_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Source deck not found.")


def _require_pptx(filename: str | None) -> None:
    if not filename:
        raise HTTPException(status_code=400, detail="A filename is required.")
    if not filename.lower().endswith(".pptx"):
        raise HTTPException(
            status_code=400,
            detail="Only .pptx files are accepted here. Use the document upload for Excel, PDF, and DOCX files.",
        )


@router.post("/deck", response_model=DeckUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_deck(
    file: UploadFile = File(...),
    catalog: CatalogService = Depends(get_catalog_service),
) -> DeckUploadResponse:
    _require_pptx(file.filename)

    storage_path, size_bytes, checksum = await LocalStorage().save_upload(file, "decks")
    source_file, source_deck, slides, notes = catalog.ingest_deck(
        original_name=file.filename,
        content_type=file.content_type,
        storage_path=storage_path,
        size_bytes=size_bytes,
        checksum=checksum,
    )
    return DeckUploadResponse(
        source_file_id=source_file.id,
        source_deck=source_deck,
        slides=slides,
        processing_notes=notes,
    )


@router.post("/deck/async", status_code=status.HTTP_202_ACCEPTED)
async def upload_deck_async(
    file: UploadFile = File(...),
) -> dict:
    """Upload a deck with background processing. Returns a task_id for SSE progress tracking."""
    _require_pptx(file.filename)

    storage_path, size_bytes, checksum = await LocalStorage().save_upload(file, "decks")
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
            catalog.ingest_deck(
                original_name=file.filename or "unknown.pptx",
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
async def upload_progress(task_id: str):
    """SSE stream of processing progress for an async upload."""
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
