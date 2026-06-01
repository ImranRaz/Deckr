"""Brand template management: upload, parse, CRUD for .potx/.pptx brand templates."""

from __future__ import annotations

import re
import shutil
from pathlib import Path
from uuid import uuid4
from zipfile import ZipFile

from fastapi import UploadFile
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
        with ZipFile(str(path), "r") as zf:
            layout_count = sum(
                1
                for n in zf.namelist()
                if re.match(r"ppt/slideLayouts/slideLayout\d+\.xml", n)
            )

            width_emu = 12192000
            height_emu = 6858000
            pres_path = "ppt/presentation.xml"
            if pres_path in zf.namelist():
                pres_xml = zf.read(pres_path).decode("utf-8")
                size_match = re.search(r'<p:sldSz\s+([^>]*)/?>', pres_xml)
                if size_match:
                    attrs = size_match.group(1)
                    cx = re.search(r'cx="(\d+)"', attrs)
                    cy = re.search(r'cy="(\d+)"', attrs)
                    if cx:
                        width_emu = int(cx.group(1))
                    if cy:
                        height_emu = int(cy.group(1))

        return layout_count, width_emu, height_emu
