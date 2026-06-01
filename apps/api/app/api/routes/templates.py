"""Brand template management endpoints."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.api.deps import get_template_service
from app.schemas.domain import BrandTemplateRead
from app.services.template_management import TemplateManagementService

router = APIRouter()


@router.post("/upload", response_model=BrandTemplateRead)
def upload_template(
    file: UploadFile = File(...),
    name: str = Form(...),
    role: str = Form(default="overall"),
    service: TemplateManagementService = Depends(get_template_service),
) -> BrandTemplateRead:
    try:
        template = service.upload_template(file, name, role)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return BrandTemplateRead.model_validate(template)


@router.get("", response_model=list[BrandTemplateRead])
def list_templates(
    service: TemplateManagementService = Depends(get_template_service),
) -> list[BrandTemplateRead]:
    templates = service.list_templates()
    return [BrandTemplateRead.model_validate(t) for t in templates]


@router.get("/{template_id}", response_model=BrandTemplateRead)
def get_template(
    template_id: str,
    service: TemplateManagementService = Depends(get_template_service),
) -> BrandTemplateRead:
    template = service.get_template(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found.")
    return BrandTemplateRead.model_validate(template)


@router.patch("/{template_id}/activate", response_model=BrandTemplateRead)
def activate_template(
    template_id: str,
    service: TemplateManagementService = Depends(get_template_service),
) -> BrandTemplateRead:
    try:
        template = service.activate_template(template_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return BrandTemplateRead.model_validate(template)


@router.delete("/{template_id}")
def delete_template(
    template_id: str,
    service: TemplateManagementService = Depends(get_template_service),
) -> dict:
    deleted = service.delete_template(template_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Template not found.")
    return {"status": "deleted"}
