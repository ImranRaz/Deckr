from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import get_catalog_service
from app.api.serializers import serialize_slide_asset
from app.models.domain import ApprovalStatus
from app.schemas.domain import (
    AssetFacetsRead,
    AssetQuery,
    SearchSuggestResponse,
    SearchSuggestionRead,
    SlideAssetList,
    SlideAssetRead,
    SlideAssetUpdate,
)
from app.services.catalog import CatalogService

router = APIRouter()


@router.get("/facets", response_model=AssetFacetsRead)
def asset_facets(catalog: CatalogService = Depends(get_catalog_service)) -> AssetFacetsRead:
    return AssetFacetsRead(**catalog.asset_facets())


@router.get("/suggest", response_model=SearchSuggestResponse)
def suggest_assets(
    q: str = Query(default="", min_length=0),
    limit: int = Query(default=10, ge=1, le=20),
    catalog: CatalogService = Depends(get_catalog_service),
) -> SearchSuggestResponse:
    items = [SearchSuggestionRead(**item) for item in catalog.suggest_assets(q, limit=limit)]
    return SearchSuggestResponse(items=items)


@router.get("", response_model=SlideAssetList)
def list_assets(
    query: str | None = None,
    taxonomy_category: str | None = None,
    slide_type: str | None = None,
    solution_plan_layer: str | None = None,
    needs_review: bool | None = None,
    proposal_archetype: str | None = None,
    domain: str | None = None,
    platform: str | None = None,
    client_name: str | None = None,
    industry: str | None = None,
    approval_status: ApprovalStatus | None = None,
    include_hidden: bool = False,
    include_content: bool = False,
    limit: int = Query(default=40, ge=1, le=250),
    offset: int = Query(default=0, ge=0),
    catalog: CatalogService = Depends(get_catalog_service),
) -> SlideAssetList:
    payload = AssetQuery(
        query=query,
        taxonomy_category=taxonomy_category,
        slide_type=slide_type,
        solution_plan_layer=solution_plan_layer,
        needs_review=needs_review,
        proposal_archetype=proposal_archetype,
        domain=domain,
        platform=platform,
        client_name=client_name,
        industry=industry,
        approval_status=approval_status,
        include_hidden=include_hidden,
        limit=limit,
        offset=offset,
    )
    items, total = catalog.list_assets(payload)
    return SlideAssetList(
        items=[serialize_slide_asset(item, include_content=include_content) for item in items],
        total=total,
    )


@router.get("/{asset_id}", response_model=SlideAssetRead)
def get_asset(
    asset_id: str,
    include_content: bool = False,
    catalog: CatalogService = Depends(get_catalog_service),
) -> SlideAssetRead:
    asset = catalog.get_asset(asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Slide asset not found.")
    return serialize_slide_asset(asset, include_content=include_content)


@router.patch("/{asset_id}", response_model=SlideAssetRead)
def update_asset_metadata(
    asset_id: str,
    payload: SlideAssetUpdate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> SlideAssetRead:
    asset = catalog.update_asset_metadata(asset_id, payload)
    if asset is None:
        raise HTTPException(status_code=404, detail="Slide asset not found.")
    return asset
