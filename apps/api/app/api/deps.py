from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.services.ai import AiProvider, get_ai_provider
from app.services.catalog import CatalogService
from app.services.composition import SlideCompositionEngine
from app.services.rfp import RfpIntelligenceService
from app.services.template_management import TemplateManagementService


def get_catalog_service(
    db: Session = Depends(get_db),
    ai_provider: AiProvider = Depends(get_ai_provider),
) -> CatalogService:
    return CatalogService(db=db, ai_provider=ai_provider)


def get_composition_engine(db: Session = Depends(get_db)) -> SlideCompositionEngine:
    return SlideCompositionEngine(db=db)


def get_rfp_service(
    db: Session = Depends(get_db),
    ai_provider: AiProvider = Depends(get_ai_provider),
) -> RfpIntelligenceService:
    return RfpIntelligenceService(db=db, ai_provider=ai_provider)


def get_template_service(db: Session = Depends(get_db)) -> TemplateManagementService:
    return TemplateManagementService(db=db)
