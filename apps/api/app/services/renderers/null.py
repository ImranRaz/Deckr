from __future__ import annotations

from pathlib import Path

from app.services.rendering import ProgressCallback, RenderProvider


class NullRenderProvider(RenderProvider):
    """No-op renderer for CI/testing or when no renderer is available."""

    def render_pptx_to_pdf(self, pptx_path: Path, output_pdf: Path) -> Path:
        raise RuntimeError("NullRenderProvider does not render")

    def render_pdf_to_pngs(
        self,
        pdf_path: Path,
        output_dir: Path,
        *,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ) -> dict[int, Path]:
        raise RuntimeError("NullRenderProvider does not render")

    def render_deck(
        self,
        *,
        deck_path: Path,
        output_dir: Path,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ):
        from app.services.rendering import RenderResult

        return RenderResult(thumbnails={}, errors=["No render provider configured."])
