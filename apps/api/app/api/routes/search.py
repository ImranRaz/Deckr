from fastapi import APIRouter, Depends

from app.api.deps import get_catalog_service
from app.api.serializers import serialize_slide_asset
from app.schemas.domain import SearchRequest, SearchResponse
from app.services.catalog import CatalogService

router = APIRouter()


@router.post("", response_model=SearchResponse)
def search_assets(
    payload: SearchRequest,
    catalog: CatalogService = Depends(get_catalog_service),
) -> SearchResponse:
    items, total = catalog.list_assets(payload)
    return SearchResponse(
        items=[serialize_slide_asset(item) for item in items],
        total=total,
        mode=payload.mode,
        semantic_ready=False,
    )
