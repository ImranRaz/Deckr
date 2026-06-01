"""Brand template management: upload, parse, CRUD for .potx/.pptx brand templates."""

from __future__ import annotations

import shutil
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from pptx import Presentation
from pptx.util import Emu
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.domain import BrandTemplate


TEMPLATES_DIR = settings.storage_root / "templates"
TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".pptx", ".potx"}


class TemplateManagementService:
    def __init__(self, db: Session):
        self.db = db

    def upload_template(self, file: UploadFile, name: str, role: str) -> BrandTemplate:
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise ValueError(f"Invalid file type '{ext}'. Must be .pptx or .potx")

        if role not in ("overall", "graphic"):
            raise ValueError(f"Invalid role '{role}'. Must be 'overall' or 'graphic'")

        file_id = str(uuid4())
        dest_path = TEMPLATES_DIR / f"{file_id}{ext}"
        with open(dest_path, "wb") as out:
            shutil.copyfileobj(file.file, out)

        layout_count, width_emu, height_emu = self._parse_template(dest_path)

        template = BrandTemplate(
            name=name,
            role=role,
            storage_path=str(dest_path),
            is_active=True,
            layout_count=layout_count,
            slide_width_emu=width_emu,
            slide_height_emu=height_emu,
        )
        self.db.add(template)

        self._deactivate_others(role, template.id)
        self.db.commit()
        self.db.refresh(template)
        return template

    def list_templates(self) -> list[BrandTemplate]:
        stmt = select(BrandTemplate).order_by(BrandTemplate.role, BrandTemplate.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def get_template(self, template_id: str) -> BrandTemplate | None:
        return self.db.get(BrandTemplate, template_id)

    def get_active_templates(self) -> dict[str, BrandTemplate | None]:
        stmt = select(BrandTemplate).where(BrandTemplate.is_active == True)  # noqa: E712
        templates = list(self.db.scalars(stmt).all())
        result: dict[str, BrandTemplate | None] = {"overall": None, "graphic": None}
        for t in templates:
            result[t.role] = t
        return result

    def activate_template(self, template_id: str) -> BrandTemplate:
        template = self.db.get(BrandTemplate, template_id)
        if not template:
            raise ValueError(f"Template '{template_id}' not found")

        self._deactivate_others(template.role, template.id)
        template.is_active = True
        self.db.commit()
        self.db.refresh(template)
        return template

    def delete_template(self, template_id: str) -> bool:
        template = self.db.get(BrandTemplate, template_id)
        if not template:
            return False

        file_path = Path(template.storage_path)
        if file_path.exists():
            file_path.unlink()

        self.db.delete(template)
        self.db.commit()
        return True

    def _deactivate_others(self, role: str, exclude_id: str) -> None:
        stmt = select(BrandTemplate).where(
            BrandTemplate.role == role,
            BrandTemplate.is_active == True,  # noqa: E712
            BrandTemplate.id != exclude_id,
        )
        for other in self.db.scalars(stmt).all():
            other.is_active = False

    def _parse_template(self, path: Path) -> tuple[int, int, int]:
        prs = Presentation(str(path))
        layout_count = sum(len(master.slide_layouts) for master in prs.slide_masters)
        width_emu = int(prs.slide_width) if prs.slide_width else Emu(12192000)
        height_emu = int(prs.slide_height) if prs.slide_height else Emu(6858000)
        return layout_count, width_emu, height_emu
