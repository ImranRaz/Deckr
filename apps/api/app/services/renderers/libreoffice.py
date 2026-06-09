from __future__ import annotations

import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path

from app.core.config import settings
from app.services.rendering import ProgressCallback, RenderProvider


class LibreOfficeRenderProvider(RenderProvider):
    """Production renderer using LibreOffice headless + pdf2image (poppler)."""

    def render_pptx_to_pdf(self, pptx_path: Path, output_pdf: Path) -> Path:
        output_pdf.parent.mkdir(parents=True, exist_ok=True)
        if output_pdf.exists():
            output_pdf.unlink()

        profile_dir = Path(tempfile.gettempdir()) / f"lo-profile-{uuid.uuid4()}"
        profile_dir.mkdir(parents=True, exist_ok=True)

        try:
            with tempfile.TemporaryDirectory() as tmpdir:
                cmd = [
                    settings.libreoffice_path,
                    "--headless",
                    "--convert-to",
                    "pdf",
                    "--outdir",
                    tmpdir,
                    f"-env:UserInstallation=file://{profile_dir}",
                    str(pptx_path),
                ]
                subprocess.run(
                    cmd,
                    check=True,
                    capture_output=True,
                    timeout=settings.render_timeout,
                )
                produced = Path(tmpdir) / (pptx_path.stem + ".pdf")
                if not produced.exists():
                    raise RuntimeError("LibreOffice did not produce PDF output")
                shutil.move(str(produced), str(output_pdf))
        finally:
            shutil.rmtree(profile_dir, ignore_errors=True)

        return output_pdf

    def render_pdf_to_pngs(
        self,
        pdf_path: Path,
        output_dir: Path,
        *,
        width: int = 1600,
        on_progress: ProgressCallback | None = None,
    ) -> dict[int, Path]:
        from pdf2image import convert_from_path

        images = convert_from_path(
            str(pdf_path),
            size=(width, None),
            fmt="png",
            thread_count=4,
        )
        thumbnails: dict[int, Path] = {}
        for i, image in enumerate(images, start=1):
            out_path = output_dir / f"slide-{i:03d}.png"
            image.save(str(out_path), "PNG")
            thumbnails[i] = out_path
            if on_progress:
                on_progress(i, len(images))
        return thumbnails
