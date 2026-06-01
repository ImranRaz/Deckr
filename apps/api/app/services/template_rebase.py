"""Template-rebased PPTX composition engine.

Transplants shapes from source slides onto a brand template's blank layout,
producing a visually consistent output regardless of source diversity.
"""

from __future__ import annotations

import hashlib
import logging
import posixpath
import re
from dataclasses import dataclass, field
from pathlib import Path
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZipFile

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.models.domain import SlideAsset, SourceDeck

logger = logging.getLogger(__name__)

REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
RT_SLIDE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide"
RT_SLIDE_LAYOUT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout"
RT_IMAGE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"
RT_CHART = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart"
RT_NOTES_SLIDE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide"

MEDIA_REL_TYPES = {
    RT_IMAGE,
    RT_CHART,
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/package",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramData",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramColors",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramStyle",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/diagramLayout",
    "http://schemas.microsoft.com/office/2007/relationships/diagramDrawing",
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/vmlDrawing",
}

RELS_HEADER = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
)
RELS_FOOTER = "</Relationships>"


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:16]


def _parse_rels(raw: bytes) -> list[tuple[str, str, str, str]]:
    """Parse rels XML → list of (rId, type, target, targetMode)."""
    results = []
    for m in re.finditer(r"<Relationship\s+([^>]*)/>", raw.decode("utf-8")):
        attrs = m.group(1)
        rid = re.search(r'Id="([^"]*)"', attrs)
        rtype = re.search(r'Type="([^"]*)"', attrs)
        target = re.search(r'Target="([^"]*)"', attrs)
        mode = re.search(r'TargetMode="([^"]*)"', attrs)
        if rid and rtype and target:
            results.append(
                (
                    rid.group(1),
                    rtype.group(1),
                    target.group(1),
                    mode.group(1) if mode else "Internal",
                )
            )
    return results


def _make_rels_xml(relationships: list[tuple[str, str, str]]) -> bytes:
    parts = [RELS_HEADER]
    for rid, rel_type, target in relationships:
        parts.append(f'<Relationship Id="{rid}" Type="{rel_type}" Target="{target}"/>')
    parts.append(RELS_FOOTER)
    return "\n".join(parts).encode("utf-8")


def _make_rels_xml_with_externals(
    relationships: list[tuple[str, str, str, str]],
) -> bytes:
    parts = [RELS_HEADER]
    for rid, rel_type, target, target_mode in relationships:
        if target_mode == "External":
            parts.append(
                f'<Relationship Id="{rid}" Type="{rel_type}" '
                f'Target="{target}" TargetMode="External"/>'
            )
        else:
            parts.append(f'<Relationship Id="{rid}" Type="{rel_type}" Target="{target}"/>')
    parts.append(RELS_FOOTER)
    return "\n".join(parts).encode("utf-8")


@dataclass
class RebaseRegistry:
    output_files: dict[str, bytes] = field(default_factory=dict)
    media_by_hash: dict[str, str] = field(default_factory=dict)
    next_slide_num: int = 1
    next_media_num: int = 1
    next_pres_rid: int = 1
    next_sld_id: int = 256
    slide_entries: list[str] = field(default_factory=list)
    pres_rels: list[tuple[str, str, str]] = field(default_factory=list)
    content_type_overrides: list[str] = field(default_factory=list)


class TemplateRebaseEngine:
    """Produces a PPTX by transplanting shapes from source slides onto a brand template."""

    def __init__(self, db: Session) -> None:
        self.db = db
        settings.export_root.mkdir(parents=True, exist_ok=True)

    def export_rebased(
        self,
        asset_ids: list[str],
        file_name: str,
        overall_template_path: Path,
        graphic_template_path: Path | None = None,
    ) -> Path:
        assets = self._load_assets(asset_ids)
        if not assets:
            raise RuntimeError("No selected slide assets were found.")

        target_name = file_name if file_name.endswith(".pptx") else f"{file_name}.pptx"
        target_path = settings.export_root / f"{uuid4()}-{target_name}"

        self._build_rebased_pptx(assets, target_path, overall_template_path, graphic_template_path)
        return target_path

    def _build_rebased_pptx(
        self,
        assets: list[SlideAsset],
        target_path: Path,
        overall_template_path: Path,
        graphic_template_path: Path | None,
    ) -> None:
        registry = RebaseRegistry()

        with ZipFile(str(overall_template_path), "r") as tzip:
            self._init_from_template(tzip, registry)
            blank_layout_rel_path = self._find_blank_layout_rel_path(tzip)
            self._template_cx, self._template_cy = self._get_source_dimensions(tzip)

        deck_zips: dict[str, ZipFile] = {}
        try:
            for asset in assets:
                source_path = self._resolve_source_path(asset.source_deck)
                deck_key = str(source_path)
                if deck_key not in deck_zips:
                    deck_zips[deck_key] = ZipFile(str(source_path), "r")

                source_zip = deck_zips[deck_key]
                content_type = self._classify_slide_content(source_zip, asset.slide_number)

                if (
                    content_type == "graphic"
                    and graphic_template_path
                    and graphic_template_path != overall_template_path
                ):
                    with ZipFile(str(graphic_template_path), "r") as gzip:
                        layout_path = self._find_blank_layout_rel_path(gzip)
                        self._transplant_slide(
                            source_zip, asset.slide_number, gzip, layout_path, registry
                        )
                else:
                    with ZipFile(str(overall_template_path), "r") as tzip:
                        self._transplant_slide(
                            source_zip,
                            asset.slide_number,
                            tzip,
                            blank_layout_rel_path,
                            registry,
                        )
        finally:
            for zf in deck_zips.values():
                zf.close()

        self._write_output(target_path, overall_template_path, registry)

    def _init_from_template(self, tzip: ZipFile, registry: RebaseRegistry) -> None:
        """Determine the max rId in the template's presentation.xml.rels."""
        pres_rels_path = "ppt/_rels/presentation.xml.rels"
        if pres_rels_path in tzip.namelist():
            rels = _parse_rels(tzip.read(pres_rels_path))
            max_rid = 0
            for rid, _, _, _ in rels:
                m = re.match(r"rId(\d+)", rid)
                if m:
                    max_rid = max(max_rid, int(m.group(1)))
            registry.next_pres_rid = max_rid + 1

    def _find_blank_layout_rel_path(self, tzip: ZipFile) -> str:
        """Find the relative path to a 'Blank' layout from ppt/slideLayouts/."""
        layout_files = sorted(
            n for n in tzip.namelist() if re.match(r"ppt/slideLayouts/slideLayout\d+\.xml", n)
        )
        for layout_path in layout_files:
            layout_xml = tzip.read(layout_path).decode("utf-8")
            name_match = re.search(r'<p:cSld\s+name="([^"]*)"', layout_xml)
            if name_match and name_match.group(1).lower().strip() in ("blank", "blank slide"):
                return "../slideLayouts/" + posixpath.basename(layout_path)

        if layout_files:
            return "../slideLayouts/" + posixpath.basename(layout_files[-1])
        return "../slideLayouts/slideLayout1.xml"

    def _classify_slide_content(self, source_zip: ZipFile, slide_number: int) -> str:
        """Classify slide as 'overall' (text-heavy) or 'graphic' (image/chart-heavy)."""
        slide_path = f"ppt/slides/slide{slide_number}.xml"
        if slide_path not in source_zip.namelist():
            return "overall"

        slide_xml = source_zip.read(slide_path).decode("utf-8")

        pic_count = len(re.findall(r"<p:pic\b", slide_xml))
        chart_count = len(re.findall(r"<c:chart\b|<a:graphic\b", slide_xml))
        diagram_count = len(re.findall(r"dgm:relIds|dgm:dataModel", slide_xml))

        text_content = re.sub(r"<[^>]+>", "", slide_xml)
        text_chars = len(text_content.strip())

        non_text_elements = pic_count + chart_count + diagram_count

        if non_text_elements >= 2 and text_chars < 200:
            return "graphic"
        if chart_count > 0 or diagram_count > 0:
            return "graphic"
        if pic_count >= 3:
            return "graphic"

        return "overall"

    def _get_source_dimensions(self, source_zip: ZipFile) -> tuple[int, int]:
        """Get slide dimensions from source deck's presentation.xml."""
        pres_path = "ppt/presentation.xml"
        if pres_path not in source_zip.namelist():
            return 12192000, 6858000
        pres_xml = source_zip.read(pres_path).decode("utf-8")
        size_match = re.search(r"<p:sldSz\s+([^>]*)/?>" , pres_xml)
        if size_match:
            attrs = size_match.group(1)
            cx = re.search(r'cx="(\d+)"', attrs)
            cy = re.search(r'cy="(\d+)"', attrs)
            if cx and cy:
                return int(cx.group(1)), int(cy.group(1))
        return 12192000, 6858000

    def _scale_shapes(
        self, shapes_xml: str, source_cx: int, source_cy: int, target_cx: int, target_cy: int
    ) -> str:
        """Scale shape positions and sizes uniformly, preserving aspect ratio."""
        if source_cx == target_cx and source_cy == target_cy:
            return shapes_xml

        scale = min(target_cx / source_cx, target_cy / source_cy)

        offset_x = int((target_cx - source_cx * scale) / 2)
        offset_y = int((target_cy - source_cy * scale) / 2)

        shapes_xml = re.sub(
            r'\b(x)="(\d+)"',
            lambda m: f'x="{int(int(m.group(2)) * scale) + offset_x}"',
            shapes_xml,
        )
        shapes_xml = re.sub(
            r'\b(y)="(\d+)"',
            lambda m: f'y="{int(int(m.group(2)) * scale) + offset_y}"',
            shapes_xml,
        )
        shapes_xml = re.sub(
            r'\b(cx)="(\d+)"',
            lambda m: f'cx="{int(int(m.group(2)) * scale)}"',
            shapes_xml,
        )
        shapes_xml = re.sub(
            r'\b(cy)="(\d+)"',
            lambda m: f'cy="{int(int(m.group(2)) * scale)}"',
            shapes_xml,
        )

        return shapes_xml

    def _transplant_slide(
        self,
        source_zip: ZipFile,
        slide_number: int,
        template_zip: ZipFile,
        layout_rel_path: str,
        registry: RebaseRegistry,
    ) -> None:
        """Core operation: copy shapes from source slide onto a new blank slide."""
        slide_path = f"ppt/slides/slide{slide_number}.xml"
        slide_rels_path = f"ppt/slides/_rels/slide{slide_number}.xml.rels"

        if slide_path not in source_zip.namelist():
            logger.warning(f"Slide {slide_number} not found in source deck, skipping.")
            return

        slide_xml = source_zip.read(slide_path).decode("utf-8")
        source_rels = []
        if slide_rels_path in source_zip.namelist():
            source_rels = _parse_rels(source_zip.read(slide_rels_path))

        media_remap = self._copy_media(source_zip, slide_number, source_rels, registry)

        shapes_xml = self._extract_shapes(slide_xml)
        shapes_xml = self._strip_placeholders(shapes_xml)
        shapes_xml = self._remap_rids(shapes_xml, media_remap)

        source_cx, source_cy = self._get_source_dimensions(source_zip)
        shapes_xml = self._scale_shapes(
            shapes_xml, source_cx, source_cy, self._template_cx, self._template_cy
        )

        out_slide_num = registry.next_slide_num
        registry.next_slide_num += 1
        out_slide_path = f"ppt/slides/slide{out_slide_num}.xml"
        out_slide_rels_path = f"ppt/slides/_rels/slide{out_slide_num}.xml.rels"

        new_slide_xml = self._build_slide_xml(shapes_xml)
        registry.output_files[out_slide_path] = new_slide_xml.encode("utf-8")

        slide_rels_entries: list[tuple[str, str, str, str]] = []
        slide_rels_entries.append(("rId1", RT_SLIDE_LAYOUT, layout_rel_path, "Internal"))

        rid_counter = 2
        for old_rid, rel_type, target, mode in source_rels:
            if rel_type in MEDIA_REL_TYPES:
                if old_rid in media_remap:
                    new_rid, new_path = media_remap[old_rid]
                    rel_target = "../media/" + posixpath.basename(new_path)
                    slide_rels_entries.append((new_rid, rel_type, rel_target, "Internal"))
            elif mode == "External":
                new_rid = f"rId{rid_counter}"
                rid_counter += 1
                slide_rels_entries.append((new_rid, rel_type, target, "External"))
                shapes_xml = shapes_xml.replace(f'r:id="{old_rid}"', f'r:id="{new_rid}"')
                new_slide_xml = self._build_slide_xml(shapes_xml)
                registry.output_files[out_slide_path] = new_slide_xml.encode("utf-8")

        registry.output_files[out_slide_rels_path] = _make_rels_xml_with_externals(
            slide_rels_entries
        )

        pres_rid = f"rId{registry.next_pres_rid}"
        registry.next_pres_rid += 1
        registry.pres_rels.append((pres_rid, RT_SLIDE, f"slides/slide{out_slide_num}.xml"))
        sld_id = registry.next_sld_id
        registry.next_sld_id += 1
        registry.slide_entries.append(f'<p:sldId id="{sld_id}" r:id="{pres_rid}"/>')
        registry.content_type_overrides.append(
            f'<Override PartName="/ppt/slides/slide{out_slide_num}.xml" '
            f'ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'
        )

    def _copy_media(
        self,
        source_zip: ZipFile,
        slide_number: int,
        source_rels: list[tuple[str, str, str, str]],
        registry: RebaseRegistry,
    ) -> dict[str, tuple[str, str]]:
        """Copy media files from source, return old_rId → (new_rId, output_media_path)."""
        remap: dict[str, tuple[str, str]] = {}
        rid_counter = 2

        for rid, rel_type, target, mode in source_rels:
            if rel_type not in MEDIA_REL_TYPES or mode == "External":
                continue

            media_src_path = posixpath.normpath(posixpath.join("ppt/slides", target))
            if media_src_path not in source_zip.namelist():
                continue

            media_data = source_zip.read(media_src_path)
            content_hash = _sha256(media_data)

            if content_hash in registry.media_by_hash:
                out_path = registry.media_by_hash[content_hash]
            else:
                ext = posixpath.splitext(media_src_path)[1]
                out_path = f"ppt/media/media{registry.next_media_num}{ext}"
                registry.next_media_num += 1
                registry.output_files[out_path] = media_data
                registry.media_by_hash[content_hash] = out_path

            new_rid = f"rId{rid_counter}"
            rid_counter += 1
            remap[rid] = (new_rid, out_path)

        return remap

    def _extract_shapes(self, slide_xml: str) -> str:
        """Extract the contents of <p:spTree> (all shapes)."""
        match = re.search(r"(<p:spTree\b[^>]*>)(.*?)(</p:spTree>)", slide_xml, re.DOTALL)
        if not match:
            return ""

        sptree_content = match.group(2)
        grp_match = re.match(
            r"\s*<p:nvGrpSpPr>.*?</p:nvGrpSpPr>\s*<p:grpSpPr>.*?</p:grpSpPr>",
            sptree_content,
            re.DOTALL,
        )
        if grp_match:
            return sptree_content[grp_match.end() :]
        return sptree_content

    def _strip_placeholders(self, shapes_xml: str) -> str:
        """Remove <p:ph .../> elements to convert placeholders to free shapes."""
        return re.sub(r"<p:ph\b[^/]*/>\s*", "", shapes_xml)

    def _remap_rids(self, shapes_xml: str, media_remap: dict[str, tuple[str, str]]) -> str:
        """Replace old rId references with new ones based on media remap."""
        for old_rid, (new_rid, _) in media_remap.items():
            shapes_xml = shapes_xml.replace(f'r:id="{old_rid}"', f'r:id="{new_rid}"')
            shapes_xml = shapes_xml.replace(f'r:embed="{old_rid}"', f'r:embed="{new_rid}"')
            shapes_xml = shapes_xml.replace(f'r:link="{old_rid}"', f'r:link="{new_rid}"')
        return shapes_xml

    def _build_slide_xml(self, shapes_xml: str) -> str:
        """Build a complete slide XML with transplanted shapes."""
        return (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n'
            "<p:cSld>\n"
            "<p:spTree>\n"
            '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>\n'
            '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/>'
            '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>\n'
            f"{shapes_xml}\n"
            "</p:spTree>\n"
            "</p:cSld>\n"
            "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>\n"
            "</p:sld>"
        )

    def _write_output(
        self, target_path: Path, template_path: Path, registry: RebaseRegistry
    ) -> None:
        """Write the final PPTX by copying template infrastructure + transplanted slides."""
        with ZipFile(str(template_path), "r") as tzip:
            with ZipFile(str(target_path), "w", ZIP_DEFLATED) as out_zip:
                existing_slides = [
                    n for n in tzip.namelist() if re.match(r"ppt/slides/slide\d+\.xml", n)
                ]
                existing_slide_rels = [
                    n
                    for n in tzip.namelist()
                    if re.match(r"ppt/slides/_rels/slide\d+\.xml\.rels", n)
                ]
                existing_notes = [
                    n
                    for n in tzip.namelist()
                    if re.match(r"ppt/notesSlides/notesSlide\d+\.xml", n)
                ]
                existing_notes_rels = [
                    n
                    for n in tzip.namelist()
                    if re.match(r"ppt/notesSlides/_rels/notesSlide\d+\.xml\.rels", n)
                ]
                skip_set = set(
                    existing_slides + existing_slide_rels + existing_notes + existing_notes_rels
                )

                for item in tzip.namelist():
                    if item in skip_set:
                        continue
                    if item == "ppt/presentation.xml":
                        pres_xml = self._patch_presentation_xml(
                            tzip.read(item).decode("utf-8"), registry
                        )
                        out_zip.writestr(item, pres_xml)
                    elif item == "ppt/_rels/presentation.xml.rels":
                        pres_rels = self._patch_presentation_rels(
                            tzip.read(item).decode("utf-8"), registry
                        )
                        out_zip.writestr(item, pres_rels)
                    elif item == "[Content_Types].xml":
                        ct_xml = self._patch_content_types(
                            tzip.read(item).decode("utf-8"), registry
                        )
                        out_zip.writestr(item, ct_xml)
                    else:
                        out_zip.writestr(item, tzip.read(item))

                for path, data in registry.output_files.items():
                    out_zip.writestr(path, data)

    def _patch_presentation_xml(self, pres_xml: str, registry: RebaseRegistry) -> str:
        """Remove template's sldIdLst entries and add our transplanted slides."""
        pres_xml = re.sub(r"<p:sldIdLst>.*?</p:sldIdLst>", "", pres_xml, flags=re.DOTALL)

        sld_list = "<p:sldIdLst>\n" + "\n".join(registry.slide_entries) + "\n</p:sldIdLst>"
        pres_xml = re.sub(r"(</p:sldMasterIdLst>)", rf"\1\n{sld_list}", pres_xml)
        return pres_xml

    def _patch_presentation_rels(self, pres_rels_xml: str, registry: RebaseRegistry) -> str:
        """Remove old slide rels and add new ones."""
        pres_rels_xml = re.sub(
            r'<Relationship[^>]*Type="[^"]*relationships/slide"[^>]*/>\s*',
            "",
            pres_rels_xml,
        )
        pres_rels_xml = re.sub(
            r'<Relationship[^>]*Type="[^"]*relationships/notesSlide"[^>]*/>\s*',
            "",
            pres_rels_xml,
        )

        new_rels = "\n".join(
            f'<Relationship Id="{rid}" Type="{rtype}" Target="{target}"/>'
            for rid, rtype, target in registry.pres_rels
        )
        pres_rels_xml = pres_rels_xml.replace("</Relationships>", f"{new_rels}\n</Relationships>")
        return pres_rels_xml

    def _patch_content_types(self, ct_xml: str, registry: RebaseRegistry) -> str:
        """Remove old slide/notes overrides, add new ones, fix presentation content type."""
        ct_xml = re.sub(
            r"<Override[^>]*PartName=\"/ppt/slides/slide\d+\.xml\"[^>]*/>\s*", "", ct_xml
        )
        ct_xml = re.sub(
            r"<Override[^>]*PartName=\"/ppt/notesSlides/notesSlide\d+\.xml\"[^>]*/>\s*",
            "",
            ct_xml,
        )

        ct_xml = re.sub(
            r"presentationml\.template\.main\+xml",
            "presentationml.presentation.main+xml",
            ct_xml,
        )

        new_overrides = "\n".join(registry.content_type_overrides)
        ct_xml = ct_xml.replace("</Types>", f"{new_overrides}\n</Types>")
        return ct_xml

    def _load_assets(self, asset_ids: list[str]) -> list[SlideAsset]:
        stmt = (
            select(SlideAsset)
            .options(selectinload(SlideAsset.source_deck).selectinload(SourceDeck.source_file))
            .where(SlideAsset.id.in_(asset_ids))
        )
        assets = list(self.db.scalars(stmt).all())
        id_order = {aid: idx for idx, aid in enumerate(asset_ids)}
        assets.sort(key=lambda a: id_order.get(a.id, 0))
        return assets

    def _resolve_source_path(self, deck: SourceDeck) -> Path:
        return Path(deck.source_file.storage_path)
