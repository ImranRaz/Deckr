from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

from app.core.config import settings
from app.services.rendering import ProgressCallback, RenderProvider


class PowerPointLocalRenderProvider(RenderProvider):
    """macOS-only dev renderer using Microsoft PowerPoint + CoreGraphics Swift script."""

    @staticmethod
    def is_available() -> bool:
        return (
            Path("/Applications/Microsoft PowerPoint.app").exists()
            and shutil.which("osascript") is not None
            and shutil.which("swift") is not None
        )

    def render_pptx_to_pdf(self, pptx_path: Path, output_pdf: Path) -> Path:
        output_pdf.parent.mkdir(parents=True, exist_ok=True)
        if output_pdf.exists():
            output_pdf.unlink()

        script = [
            'tell application "Microsoft PowerPoint"',
            f'set deckFile to POSIX file "{pptx_path}"',
            f'set pdfFile to POSIX file "{output_pdf}"',
            "open deckFile",
            "save active presentation in pdfFile as save as PDF",
            "close active presentation saving no",
            "end tell",
        ]
        command = ["osascript"]
        for line in script:
            command.extend(["-e", line])
        subprocess.run(command, check=True, timeout=settings.render_timeout)
        if not output_pdf.exists():
            raise subprocess.SubprocessError("PowerPoint did not produce a PDF export.")
        return output_pdf

    def render_pdf_to_pngs(
        self,
        pdf_path: Path,
        output_dir: Path,
        *,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ) -> dict[int, Path]:
        swift = shutil.which("swift")
        if swift is None:
            raise subprocess.SubprocessError("Swift runtime is unavailable for PDF page rendering.")

        script_path = Path(__file__).parent.parent / "render_pdf_pages.swift"
        module_cache = Path("/private/tmp/deckr-swift-module-cache")
        module_cache.mkdir(parents=True, exist_ok=True)

        command = [swift, str(script_path), str(pdf_path), str(output_dir), str(width)]

        rendered: dict[int, Path] = {}
        count = 0

        proc = subprocess.Popen(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env={**os.environ, "CLANG_MODULE_CACHE_PATH": str(module_cache)},
        )

        try:
            for line in proc.stdout:  # type: ignore[union-attr]
                path = Path(line.strip())
                if not path.name.startswith("slide-") or path.suffix.lower() != ".png":
                    continue
                try:
                    slide_number = int(path.stem.removeprefix("slide-"))
                except ValueError:
                    continue
                rendered[slide_number] = path
                count += 1
                if on_progress:
                    on_progress(count, 0)

            proc.wait(timeout=settings.render_timeout)
            if proc.returncode != 0:
                stderr = proc.stderr.read() if proc.stderr else ""  # type: ignore[union-attr]
                raise subprocess.SubprocessError(f"Swift render failed: {stderr}")
        except subprocess.TimeoutExpired:
            proc.kill()
            raise

        return rendered
