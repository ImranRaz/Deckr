from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.api.deps import get_catalog_service, get_composition_engine
from app.schemas.domain import ExportRequest
from app.services.catalog import CatalogService
from app.services.composition import SlideCompositionEngine

router = APIRouter()


@router.post("/pptx", response_class=FileResponse)
def export_pptx(
    payload: ExportRequest,
    catalog: CatalogService = Depends(get_catalog_service),
    composer: SlideCompositionEngine = Depends(get_composition_engine),
) -> FileResponse:
    asset_ids = payload.asset_ids
    if payload.collection_id:
        collection = catalog.get_collection(payload.collection_id)
        if collection is None:
            raise HTTPException(status_code=404, detail="Collection not found.")
        asset_ids = [
            item.slide_asset_id
            for item in sorted(collection.items, key=lambda collection_item: collection_item.position)
        ]

    if not asset_ids:
        raise HTTPException(status_code=400, detail="No slide assets were selected for export.")

    try:
        target_path = composer.export_assets(asset_ids, payload.file_name)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return FileResponse(
        path=target_path,
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename=payload.file_name,
    )

