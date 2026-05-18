from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.api.deps import get_rfp_service
from app.schemas.domain import (
    AmendmentRequest,
    PursuitCreate,
    PursuitRead,
    RfpUploadResponse,
    StoryboardRead,
    StoryboardRequest,
)
from app.services.rfp import RfpIntelligenceService

router = APIRouter()


@router.get("", response_model=list[PursuitRead])
def list_pursuits(
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> list[PursuitRead]:
    return rfp_service.list_pursuits()


@router.post("", response_model=PursuitRead, status_code=status.HTTP_201_CREATED)
def create_pursuit(
    payload: PursuitCreate,
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> PursuitRead:
    return rfp_service.create_pursuit(payload)


@router.get("/{pursuit_id}", response_model=PursuitRead)
def get_pursuit(
    pursuit_id: str,
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> PursuitRead:
    pursuit = rfp_service.get_pursuit(pursuit_id)
    if pursuit is None:
        raise HTTPException(status_code=404, detail="Pursuit not found.")
    return pursuit


@router.post("/{pursuit_id}/rfp", response_model=RfpUploadResponse)
async def upload_rfp(
    pursuit_id: str,
    file: UploadFile = File(...),
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> RfpUploadResponse:
    try:
        pursuit, notes = await rfp_service.process_rfp_upload(pursuit_id, file)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return RfpUploadResponse(
        pursuit=pursuit,
        brief=pursuit.rfp_brief,
        clarification_questions=pursuit.questions,
        requirements=pursuit.requirements,
        processing_notes=notes,
    )


@router.post("/{pursuit_id}/storyboard", response_model=StoryboardRead)
def generate_storyboard(
    pursuit_id: str,
    payload: StoryboardRequest,
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> StoryboardRead:
    try:
        return rfp_service.generate_storyboard(pursuit_id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{pursuit_id}/amendment", response_model=PursuitRead)
def process_amendment(
    pursuit_id: str,
    payload: AmendmentRequest,
    rfp_service: RfpIntelligenceService = Depends(get_rfp_service),
) -> PursuitRead:
    try:
        return rfp_service.process_amendment(pursuit_id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

