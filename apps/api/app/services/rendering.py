from __future__ import annotations

import abc
import shutil
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

from app.core.config import settings

ProgressCallback = Callable[[int, int], None]


@dataclass(frozen=True)
class RenderResult:
    """Output of a PPTX render operation."""

    thumbnails: dict[int, Path]
    errors: list[str] = field(default_factory=list)


class RenderProvider(abc.ABC):
    """Provider-agnostic contract for PPTX → PDF → PNG rendering."""

    @abc.abstractmethod
    def render_pptx_to_pdf(self, pptx_path: Path, output_pdf: Path) -> Path: ...

    @abc.abstractmethod
    def render_pdf_to_pngs(
        self,
        pdf_path: Path,
        output_dir: Path,
        *,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ) -> dict[int, Path]: ...

    def render_deck(
        self,
        *,
        deck_path: Path,
        output_dir: Path,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ) -> RenderResult:
        output_dir.mkdir(parents=True, exist_ok=True)
        pdf_path = output_dir / "source.pdf"

        try:
            self.render_pptx_to_pdf(deck_path, pdf_path)
        except Exception as exc:
            return RenderResult(thumbnails={}, errors=[f"PDF export failed: {exc}"])

        try:
            thumbnails = self.render_pdf_to_pngs(
                pdf_path, output_dir, width=width, on_progress=on_progress
            )
        except Exception as exc:
            return RenderResult(thumbnails={}, errors=[f"PNG rendering failed: {exc}"])
        finally:
            if pdf_path.exists():
                pdf_path.unlink()

        return RenderResult(thumbnails=thumbnails)


def get_render_provider() -> RenderProvider:
    from app.services.renderers.libreoffice import LibreOfficeRenderProvider
    from app.services.renderers.null import NullRenderProvider
    from app.services.renderers.powerpoint_local import PowerPointLocalRenderProvider

    provider_name = settings.render_provider.lower()

    if provider_name == "none":
        return NullRenderProvider()

    if provider_name == "auto":
        if PowerPointLocalRenderProvider.is_available():
            return PowerPointLocalRenderProvider()
        if shutil.which(settings.libreoffice_path):
            return LibreOfficeRenderProvider()
        return NullRenderProvider()

    if provider_name == "libreoffice":
        return LibreOfficeRenderProvider()

    if provider_name == "powerpoint_local":
        return PowerPointLocalRenderProvider()

    raise ValueError(f"Unknown render provider: {provider_name}")
