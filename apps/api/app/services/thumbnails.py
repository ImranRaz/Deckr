from __future__ import annotations

from pathlib import Path

from app.core.config import settings
from app.services.rendering import ProgressCallback, RenderProvider, get_render_provider


class SlideThumbnailService:
    """Render PPTX slides into static PNG previews.

    Delegates to a configured RenderProvider (LibreOffice, local PowerPoint, etc.).
    Provider is selected via RENDER_PROVIDER env var.
    """

    def __init__(
        self, storage_root: Path | None = None, render_provider: RenderProvider | None = None
    ) -> None:
        self.storage_root = storage_root or settings.storage_root
        self.render_provider = render_provider or get_render_provider()

    def render_pptx(
        self,
        *,
        deck_path: Path,
        deck_id: str,
        expected_slide_count: int,
        on_progress: ProgressCallback | None = None,
    ) -> tuple[dict[int, str], list[str]]:
        notes: list[str] = []
        if deck_path.suffix.lower() != ".pptx":
            return {}, [
                "Thumbnail rendering skipped. Only PPTX decks are supported for slide previews."
            ]

        output_dir = self.storage_root / "thumbnails" / deck_id
        result = self.render_provider.render_deck(
            deck_path=deck_path.resolve(),
            output_dir=output_dir.resolve(),
            width=settings.thumbnail_width,
            on_progress=on_progress,
        )

        if result.errors:
            return {}, result.errors

        paths: dict[int, str] = {}
        for slide_number in range(1, expected_slide_count + 1):
            rendered_path = result.thumbnails.get(slide_number)
            if rendered_path and rendered_path.exists():
                paths[slide_number] = f"/files/thumbnails/{deck_id}/{rendered_path.name}"

        if paths:
            notes.append(f"Rendered {len(paths)} slide thumbnail{'s' if len(paths) != 1 else ''}.")
        else:
            notes.append("Thumbnail rendering completed but no slide images were produced.")
        return paths, notes
