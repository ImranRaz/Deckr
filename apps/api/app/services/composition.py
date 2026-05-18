from __future__ import annotations

from pathlib import Path
from uuid import uuid4
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.models.domain import SlideAsset, SourceDeck


PRESENTATION_XML = "ppt/presentation.xml"
PRESENTATION_RELS = "ppt/_rels/presentation.xml.rels"
PML_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
ET.register_namespace("p", PML_NS)
ET.register_namespace("r", REL_NS)


class SlideCompositionEngine:
    """Compose, do not design.

    The MVP keeps this behind a service boundary. The current editable path supports
    same-source-deck slide subsets by preserving the original PPTX package and pruning the
    presentation slide list. Multi-source-deck merging remains behind this boundary because it
    requires relationship/media/master remapping between packages.
    """

    def __init__(self, db: Session) -> None:
        self.db = db
        settings.export_root.mkdir(parents=True, exist_ok=True)

    def export_assets(self, asset_ids: list[str], file_name: str) -> Path:
        assets = self._load_assets(asset_ids)
        if not assets:
            raise RuntimeError("No selected slide assets were found.")

        target_name = file_name if file_name.endswith(".pptx") else f"{file_name}.pptx"
        target_path = settings.export_root / f"{uuid4()}-{target_name}"

        deck_ids = {asset.source_deck_id for asset in assets}
        if len(deck_ids) != 1:
            raise RuntimeError(
                "Editable export currently supports slides from one uploaded source deck. "
                "Multi-deck composition is planned for the next PPTX composition milestone."
            )

        source_deck = assets[0].source_deck
        source_file = source_deck.source_file if source_deck else None
        if source_file is None:
            raise RuntimeError("The selected slide source deck is missing its original file.")

        source_path = Path(source_file.storage_path)
        if not source_path.is_absolute():
            source_path = Path.cwd() / source_path
        if not source_path.exists():
            raise RuntimeError("The original uploaded PPTX file is missing from local storage.")

        selected_slide_numbers = [asset.slide_number for asset in assets]
        self._copy_source_deck_subset(source_path, target_path, selected_slide_numbers)
        return target_path

    def _load_assets(self, asset_ids: list[str]) -> list[SlideAsset]:
        if not asset_ids:
            return []

        statement = (
            select(SlideAsset)
            .where(SlideAsset.id.in_(asset_ids))
            .options(
                selectinload(SlideAsset.source_deck)
                .selectinload(SourceDeck.source_file)
            )
        )
        by_id = {asset.id: asset for asset in self.db.scalars(statement).all()}
        return [by_id[asset_id] for asset_id in asset_ids if asset_id in by_id]

    def _copy_source_deck_subset(
        self,
        source_path: Path,
        target_path: Path,
        selected_slide_numbers: list[int],
    ) -> None:
        selected_slide_targets = {f"slides/slide{slide_number}.xml" for slide_number in selected_slide_numbers}

        with ZipFile(source_path, "r") as source_zip:
            presentation_xml = ET.fromstring(source_zip.read(PRESENTATION_XML))
            presentation_rels = ET.fromstring(source_zip.read(PRESENTATION_RELS))

            slide_rel_ids = self._slide_relationship_ids(presentation_rels, selected_slide_targets)
            if len(slide_rel_ids) != len(selected_slide_targets):
                raise RuntimeError("Could not map every selected slide to the source PPTX relationships.")

            self._filter_presentation_slides(presentation_xml, slide_rel_ids)
            self._filter_presentation_relationships(presentation_rels, slide_rel_ids)

            with ZipFile(target_path, "w", ZIP_DEFLATED) as target_zip:
                for item in source_zip.infolist():
                    if item.filename == PRESENTATION_XML:
                        target_zip.writestr(item, ET.tostring(presentation_xml, encoding="utf-8", xml_declaration=True))
                    elif item.filename == PRESENTATION_RELS:
                        target_zip.writestr(item, ET.tostring(presentation_rels, encoding="utf-8", xml_declaration=True))
                    else:
                        target_zip.writestr(item, source_zip.read(item.filename))

    def _slide_relationship_ids(self, rels_root: ET.Element, selected_targets: set[str]) -> set[str]:
        slide_rel_ids: set[str] = set()
        for rel in rels_root.findall(f"{{{PKG_REL_NS}}}Relationship"):
            target = rel.attrib.get("Target", "")
            if target in selected_targets:
                rel_id = rel.attrib.get("Id")
                if rel_id:
                    slide_rel_ids.add(rel_id)
        return slide_rel_ids

    def _filter_presentation_slides(self, presentation_root: ET.Element, slide_rel_ids: set[str]) -> None:
        slide_id_list = presentation_root.find(f"{{{PML_NS}}}sldIdLst")
        if slide_id_list is None:
            raise RuntimeError("Source PPTX is missing a presentation slide list.")

        for slide_id in list(slide_id_list):
            rel_id = slide_id.attrib.get(f"{{{REL_NS}}}id")
            if rel_id not in slide_rel_ids:
                slide_id_list.remove(slide_id)

    def _filter_presentation_relationships(self, rels_root: ET.Element, slide_rel_ids: set[str]) -> None:
        for rel in list(rels_root):
            rel_type = rel.attrib.get("Type", "")
            rel_id = rel.attrib.get("Id")
            if rel_type.endswith("/slide") and rel_id not in slide_rel_ids:
                rels_root.remove(rel)
