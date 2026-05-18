from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.core.config import settings
from app.db.session import create_database_schema


def create_app() -> FastAPI:
    app = FastAPI(
        title="DECKR API",
        version="0.1.0",
        description="Proposal asset catalog, pursuit intelligence, and PPTX composition API.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.on_event("startup")
    def on_startup() -> None:
        create_database_schema()

    @app.get("/health", tags=["system"])
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "deckr-api"}

    app.include_router(api_router, prefix="/api")
    app.mount("/files", StaticFiles(directory=settings.storage_root), name="files")
    return app


app = create_app()
