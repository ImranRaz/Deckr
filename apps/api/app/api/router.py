from fastapi import APIRouter

from app.api.routes import (
    assets,
    catalogs,
    collections,
    export,
    knowledge_assets,
    pursuits,
    search,
    templates,
    upload,
)

api_router = APIRouter()
api_router.include_router(catalogs.router, prefix="/catalogs", tags=["catalogs"])
api_router.include_router(upload.router, prefix="/upload", tags=["upload"])
api_router.include_router(assets.router, prefix="/assets", tags=["assets"])
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(collections.router, prefix="/collections", tags=["collections"])
api_router.include_router(export.router, prefix="/export", tags=["export"])
api_router.include_router(pursuits.router, prefix="/pursuits", tags=["pursuits"])
api_router.include_router(
    knowledge_assets.router, prefix="/knowledge-assets", tags=["knowledge-assets"]
)
api_router.include_router(templates.router, prefix="/templates", tags=["templates"])
