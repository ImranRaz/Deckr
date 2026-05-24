from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = Field(default="sqlite:///./deckr_dev.db", alias="DATABASE_URL")
    storage_root: Path = Field(default=Path("./storage"), alias="STORAGE_ROOT")
    export_root: Path = Field(default=Path("./exports"), alias="EXPORT_ROOT")
    ai_provider: str = Field(default="mock", alias="AI_PROVIDER")
    cors_origins: list[str] = Field(
        default=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:3003",
            "http://127.0.0.1:3003",
        ],
        alias="CORS_ORIGINS",
    )

    render_provider: str = Field(default="auto", alias="RENDER_PROVIDER")
    libreoffice_path: str = Field(default="soffice", alias="LIBREOFFICE_PATH")
    render_timeout: int = Field(default=180, alias="RENDER_TIMEOUT")
    thumbnail_width: int = Field(default=1600, alias="THUMBNAIL_WIDTH")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.storage_root.mkdir(parents=True, exist_ok=True)
    settings.export_root.mkdir(parents=True, exist_ok=True)
    return settings


settings = get_settings()
