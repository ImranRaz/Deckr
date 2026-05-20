from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_catalog_service
from app.api.serializers import serialize_collection, serialize_collection_item
from app.schemas.domain import (
    CollectionCreate,
    CollectionItemCreate,
    CollectionItemMove,
    CollectionItemRead,
    CollectionItemsReorder,
    CollectionRead,
    CollectionUpdate,
)
from app.services.catalog import CatalogService

router = APIRouter()


@router.get("", response_model=list[CollectionRead])
def list_collections(
    catalog: CatalogService = Depends(get_catalog_service),
) -> list[CollectionRead]:
    return [serialize_collection(collection) for collection in catalog.list_collections()]


@router.post("", response_model=CollectionRead, status_code=status.HTTP_201_CREATED)
def create_collection(
    payload: CollectionCreate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionRead:
    return serialize_collection(catalog.create_collection(payload))


@router.get("/{collection_id}", response_model=CollectionRead)
def get_collection(
    collection_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionRead:
    collection = catalog.get_collection(collection_id)
    if collection is None:
        raise HTTPException(status_code=404, detail="Collection not found.")
    return serialize_collection(collection)


@router.patch("/{collection_id}", response_model=CollectionRead)
def update_collection(
    collection_id: str,
    payload: CollectionUpdate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionRead:
    collection = catalog.update_collection(collection_id, payload)
    if collection is None:
        raise HTTPException(status_code=404, detail="Collection not found or preview slide not in collection.")
    return serialize_collection(collection)


@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_collection(
    collection_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> None:
    removed = catalog.delete_collection(collection_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Collection not found.")


@router.post(
    "/{collection_id}/items",
    response_model=CollectionItemRead,
    status_code=status.HTTP_201_CREATED,
)
def add_collection_item(
    collection_id: str,
    payload: CollectionItemCreate,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionItemRead:
    item = catalog.add_collection_item(collection_id, payload)
    if item is None:
        raise HTTPException(status_code=404, detail="Collection or slide asset not found.")
    return serialize_collection_item(item)


@router.put("/{collection_id}/items/reorder", response_model=CollectionRead)
def reorder_collection_items(
    collection_id: str,
    payload: CollectionItemsReorder,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionRead:
    collection = catalog.reorder_collection_items(collection_id, payload.item_ids)
    if collection is None:
        raise HTTPException(status_code=400, detail="Invalid collection item order.")
    return serialize_collection(collection)


@router.patch("/{collection_id}/items/{item_id}", response_model=CollectionItemRead)
def move_collection_item(
    collection_id: str,
    item_id: str,
    payload: CollectionItemMove,
    catalog: CatalogService = Depends(get_catalog_service),
) -> CollectionItemRead:
    item = catalog.move_collection_item(collection_id, item_id, payload)
    if item is None:
        raise HTTPException(status_code=404, detail="Collection item not found.")
    return serialize_collection_item(item)


@router.delete("/{collection_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_collection_item(
    collection_id: str,
    item_id: str,
    catalog: CatalogService = Depends(get_catalog_service),
) -> None:
    removed = catalog.remove_collection_item(collection_id, item_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Collection item not found.")
