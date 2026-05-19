from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.models.domain import Base

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)


def create_database_schema() -> None:
    """Create local dev tables.

    Production deployments should run the SQL migrations in apps/api/migrations.
    """
    Base.metadata.create_all(bind=engine)
    if engine.dialect.name == "sqlite":
        _ensure_sqlite_dev_columns()


def _ensure_sqlite_dev_columns() -> None:
    """Keep local SQLite dev databases compatible with additive schema changes."""
    with engine.begin() as connection:
        slide_columns = {
            row[1]
            for row in connection.exec_driver_sql("PRAGMA table_info(slide_assets)").fetchall()
        }
        if "tags" not in slide_columns:
            connection.exec_driver_sql(
                "ALTER TABLE slide_assets ADD COLUMN tags JSON NOT NULL DEFAULT '[]'"
            )
        slide_column_definitions = {
            "slide_type": "VARCHAR(80)",
            "solution_plan_layer": "VARCHAR(160)",
            "section_context": "VARCHAR(255)",
            "confidence_score": "FLOAT",
            "classification_reason": "TEXT",
            "needs_review": "BOOLEAN NOT NULL DEFAULT 0",
            "hidden_from_gallery": "BOOLEAN NOT NULL DEFAULT 0",
        }
        for column_name, definition in slide_column_definitions.items():
            if column_name not in slide_columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE slide_assets ADD COLUMN {column_name} {definition}"
                )

        deck_columns = {
            row[1]
            for row in connection.exec_driver_sql("PRAGMA table_info(source_decks)").fetchall()
        }
        deck_column_definitions = {
            "deck_content_type": "VARCHAR(120)",
            "industry": "VARCHAR(120)",
            "domain": "VARCHAR(120)",
            "platform": "VARCHAR(120)",
            "offering": "VARCHAR(160)",
            "implementation_context": "TEXT",
            "reusable_evidence_type": "VARCHAR(120)",
            "confidentiality": "VARCHAR(80)",
            "approval_status": "VARCHAR(32) NOT NULL DEFAULT 'Draft'",
        }
        for column_name, definition in deck_column_definitions.items():
            if column_name not in deck_columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE source_decks ADD COLUMN {column_name} {definition}"
                )

        collection_columns = {
            row[1]
            for row in connection.exec_driver_sql("PRAGMA table_info(collections)").fetchall()
        }
        collection_column_definitions = {
            "preview_slide_asset_id": "VARCHAR(36)",
        }
        for column_name, definition in collection_column_definitions.items():
            if column_name not in collection_columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE collections ADD COLUMN {column_name} {definition}"
                )


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
