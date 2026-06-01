from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.api.deps import get_catalog_service, get_composition_engine, get_template_service
from app.schemas.domain import ExportRequest, RebasedExportRequest
from app.services.catalog import CatalogService
from app.services.composition import SlideCompositionEngine
from app.services.template_management import TemplateManagementService
from app.services.template_rebase import TemplateRebaseEngine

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
            for item in sorted(
                collection.items, key=lambda collection_item: collection_item.position
            )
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


@router.post("/pptx/rebased", response_class=FileResponse)
def export_pptx_rebased(
    payload: RebasedExportRequest,
    catalog: CatalogService = Depends(get_catalog_service),
    template_service: TemplateManagementService = Depends(get_template_service),
) -> FileResponse:
    """Template-rebased export: transplants shapes onto brand template."""
    asset_ids = payload.asset_ids
    if payload.collection_id:
        collection = catalog.get_collection(payload.collection_id)
        if collection is None:
            raise HTTPException(status_code=404, detail="Collection not found.")
        asset_ids = [
            item.slide_asset_id for item in sorted(collection.items, key=lambda ci: ci.position)
        ]

    if not asset_ids:
        raise HTTPException(status_code=400, detail="No slide assets were selected for export.")

    active_templates = template_service.get_active_templates()
    overall_template = active_templates.get("overall")
    graphic_template = active_templates.get("graphic")

    if payload.overall_template_id:
        overall_template = template_service.get_template(payload.overall_template_id)
    if payload.graphic_template_id:
        graphic_template = template_service.get_template(payload.graphic_template_id)

    if not overall_template:
        raise HTTPException(
            status_code=400,
            detail="No active brand template found. Upload a template in Admin first.",
        )

    overall_path = Path(overall_template.storage_path)
    graphic_path = Path(graphic_template.storage_path) if graphic_template else None

    engine = TemplateRebaseEngine(db=template_service.db)
    try:
        target_path = engine.export_rebased(
            asset_ids, payload.file_name, overall_path, graphic_path
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return FileResponse(
        path=target_path,
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename=payload.file_name,
    )
