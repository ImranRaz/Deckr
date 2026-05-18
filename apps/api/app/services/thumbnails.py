from __future__ import annotations

import shutil
import subprocess
import os
from pathlib import Path

from app.core.config import settings


class SlideThumbnailService:
    """Render PPTX slides into static PNG previews.

    Local MVP renderer order:
    1. Microsoft PowerPoint on macOS exports the deck to PDF.
    2. A bundled CoreGraphics Swift script renders each PDF page to PNG.

    TODO: Replace the PowerPoint automation dependency with a server-side renderer
    such as LibreOffice or a dedicated document conversion service in production.
    """

    def __init__(self, storage_root: Path | None = None) -> None:
        self.storage_root = storage_root or settings.storage_root

    def render_pptx(
        self,
        *,
        deck_path: Path,
        deck_id: str,
        expected_slide_count: int,
    ) -> tuple[dict[int, str], list[str]]:
        notes: list[str] = []
        if deck_path.suffix.lower() != ".pptx":
            return {}, ["Thumbnail rendering skipped. Only PPTX decks are supported for slide previews."]

        output_dir = self.storage_root / "thumbnails" / deck_id
        output_dir.mkdir(parents=True, exist_ok=True)
        pdf_path = output_dir / "source.pdf"

        if not self._can_use_powerpoint():
            return {}, ["PowerPoint renderer unavailable. Slide thumbnails were not generated."]

        try:
            self._export_pdf_with_powerpoint(deck_path.resolve(), pdf_path.resolve())
            rendered = self._render_pdf_pages(pdf_path.resolve(), output_dir.resolve())
        except (OSError, subprocess.SubprocessError) as error:
            return {}, [f"Slide thumbnail rendering failed: {error}"]

        paths: dict[int, str] = {}
        for slide_number in range(1, expected_slide_count + 1):
            rendered_path = rendered.get(slide_number)
            if rendered_path and rendered_path.exists():
                paths[slide_number] = f"/files/thumbnails/{deck_id}/{rendered_path.name}"

        if paths:
            notes.append(f"Rendered {len(paths)} slide thumbnail{'s' if len(paths) != 1 else ''}.")
        else:
            notes.append("Thumbnail rendering completed but no slide images were produced.")
        if pdf_path.exists():
            pdf_path.unlink()
        return paths, notes

    @staticmethod
    def _can_use_powerpoint() -> bool:
        return Path("/Applications/Microsoft PowerPoint.app").exists() and shutil.which("osascript") is not None

    @staticmethod
    def _export_pdf_with_powerpoint(deck_path: Path, pdf_path: Path) -> None:
        pdf_path.parent.mkdir(parents=True, exist_ok=True)
        if pdf_path.exists():
            pdf_path.unlink()

        script = [
            'tell application "Microsoft PowerPoint"',
            f'set deckFile to POSIX file "{deck_path}"',
            f'set pdfFile to POSIX file "{pdf_path}"',
            "open deckFile",
            "save active presentation in pdfFile as save as PDF",
            "close active presentation saving no",
            "end tell",
        ]
        command = ["osascript"]
        for line in script:
            command.extend(["-e", line])
        subprocess.run(command, check=True, timeout=180)
        if not pdf_path.exists():
            raise subprocess.SubprocessError("PowerPoint did not produce a PDF export.")

    @staticmethod
    def _render_pdf_pages(pdf_path: Path, output_dir: Path) -> dict[int, Path]:
        swift = shutil.which("swift")
        if swift is None:
            raise subprocess.SubprocessError("Swift runtime is unavailable for PDF page rendering.")

        script_path = Path(__file__).with_name("render_pdf_pages.swift")
        module_cache = Path("/private/tmp/deckr-swift-module-cache")
        module_cache.mkdir(parents=True, exist_ok=True)

        command = [
            swift,
            str(script_path),
            str(pdf_path),
            str(output_dir),
            "1600",
        ]
        result = subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True,
            timeout=180,
            env={**os.environ, "CLANG_MODULE_CACHE_PATH": str(module_cache)},
        )

        rendered: dict[int, Path] = {}
        for line in result.stdout.splitlines():
            path = Path(line.strip())
            if not path.name.startswith("slide-") or path.suffix.lower() != ".png":
                continue
            try:
                slide_number = int(path.stem.removeprefix("slide-"))
            except ValueError:
                continue
            rendered[slide_number] = path
        return rendered
