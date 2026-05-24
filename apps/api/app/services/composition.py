from __future__ import annotations

import hashlib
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


PRESENTATION_XML = "ppt/presentation.xml"
PRESENTATION_RELS = "ppt/_rels/presentation.xml.rels"
CONTENT_TYPES_XML = "[Content_Types].xml"
PML_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
RT_SLIDE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide"
RT_SLIDE_LAYOUT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout"
RT_SLIDE_MASTER = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster"
RT_THEME = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme"
RT_IMAGE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"

RELS_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
RELS_FOOTER = "</Relationships>"


def _make_rels_xml(relationships: list[tuple[str, str, str]]) -> bytes:
    """Build a rels XML file from (rId, type, target) tuples."""
    parts = [RELS_HEADER]
    for rid, rel_type, target in relationships:
        parts.append(f'<Relationship Id="{rid}" Type="{rel_type}" Target="{target}"/>')
    parts.append(RELS_FOOTER)
    return "\n".join(parts).encode("utf-8")


def _parse_rels_raw(raw: bytes) -> list[tuple[str, str, str, str]]:
    """Parse a rels file into (rId, type, target, targetMode) tuples."""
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


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:16]


@dataclass
class SlideDependency:
    deck_path: str
    slide_number: int
    layout_path: str
    master_path: str
    theme_path: str


@dataclass
class GraftRegistry:
    output_files: dict[str, bytes] = field(default_factory=dict)

    # Dedup by content hash → dst path in output
    themes_by_hash: dict[str, str] = field(default_factory=dict)
    masters_by_hash: dict[str, str] = field(default_factory=dict)
    layouts_by_hash: dict[str, str] = field(default_factory=dict)
    media_by_hash: dict[str, str] = field(default_factory=dict)

    # Source-path lookup: (deck_path, src_path) → dst path
    themes_by_source: dict[tuple[str, str], str] = field(default_factory=dict)
    masters_by_source: dict[tuple[str, str], str] = field(default_factory=dict)
    layouts_by_source: dict[tuple[str, str], str] = field(default_factory=dict)

    # Master → list of (layout_dst_path, layout_rid) for sldLayoutIdLst patching
    master_layout_entries: dict[str, list[tuple[str, str]]] = field(default_factory=dict)
    # Master → next available rId counter for master rels
    master_next_rid: dict[str, int] = field(default_factory=dict)
    # Master → list of rels tuples
    master_rels: dict[str, list[tuple[str, str, str]]] = field(default_factory=dict)

    # Counters
    next_theme_num: int = 1
    next_master_num: int = 1
    next_layout_num: int = 1
    next_slide_num: int = 1
    next_media_num: dict[str, int] = field(default_factory=dict)

    # Presentation-level tracking
    pres_rels: list[tuple[str, str, str]] = field(default_factory=list)
    sld_id_entries: list[str] = field(default_factory=list)
    master_id_entries: list[str] = field(default_factory=list)
    next_pres_rid: int = 1
    next_sld_id: int = 256
    next_master_id: int = 2147483648
    next_layout_id: int = 2147483649  # globally unique across all masters


class SlideCompositionEngine:
    """Full-fidelity PPTX composition engine.

    Single-deck exports prune the original file (perfect fidelity).
    Multi-deck exports use additive grafting: each slide keeps its own
    layout → master → theme chain. No "base deck" preference.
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

        if len(deck_ids) == 1:
            source_path = self._resolve_source_path(assets[0].source_deck)
            selected_slide_numbers = [asset.slide_number for asset in assets]
            self._copy_source_deck_subset(source_path, target_path, selected_slide_numbers)
        else:
            self._merge_multi_deck(assets, target_path)

        return target_path

    # ------------------------------------------------------------------
    # Multi-deck merge: No-base additive graft
    # ------------------------------------------------------------------

    def _merge_multi_deck(self, assets: list[SlideAsset], target_path: Path) -> None:
        deck_paths: dict[str, Path] = {}
        for asset in assets:
            if asset.source_deck_id not in deck_paths:
                deck_paths[asset.source_deck_id] = self._resolve_source_path(asset.source_deck)

        # Open all source ZIPs (cached for the duration of the merge)
        deck_zips: dict[str, ZipFile] = {}
        try:
            for deck_id, path in deck_paths.items():
                deck_zips[deck_id] = ZipFile(path, "r")

            registry = GraftRegistry()

            # Phase 1: Initialize empty shell from first source
            first_zip = deck_zips[assets[0].source_deck_id]
            self._init_empty_package(registry, first_zip)

            # Phase 2: Resolve dependencies for each slide
            deps: list[SlideDependency] = []
            for asset in assets:
                fzip = deck_zips[asset.source_deck_id]
                dep = self._resolve_slide_dependency(
                    str(deck_paths[asset.source_deck_id]), fzip, asset.slide_number
                )
                deps.append(dep)

            # Phase 3 & 4: Graft bottom-up (theme → master → layout → slide)
            for asset, dep in zip(assets, deps):
                fzip = deck_zips[asset.source_deck_id]
                deck_str = dep.deck_path

                # Graft theme (deduped)
                theme_dst = self._graft_theme(registry, fzip, deck_str, dep.theme_path)

                # Graft master (deduped)
                master_dst = self._graft_master(
                    registry, fzip, deck_str, dep.master_path, theme_dst
                )

                # Graft layout (deduped)
                layout_dst = self._graft_layout(
                    registry, fzip, deck_str, dep.layout_path, master_dst
                )

                # Graft slide (never deduped)
                self._graft_slide(registry, fzip, dep.slide_number, layout_dst)

            # Patch master XMLs to have correct sldLayoutIdLst
            for master_dst in set(registry.master_layout_entries.keys()):
                self._patch_master_layout_list(registry, master_dst)
                # Write master rels
                rels_path = (
                    master_dst.replace("ppt/slideMasters/", "ppt/slideMasters/_rels/") + ".rels"
                )
                registry.output_files[rels_path] = _make_rels_xml(
                    registry.master_rels.get(master_dst, [])
                )

            # Add presentation-level theme reference (PowerPoint requires one)
            if registry.themes_by_hash:
                first_theme = next(iter(registry.themes_by_hash.values()))
                theme_pres_rid = f"rId{registry.next_pres_rid}"
                registry.next_pres_rid += 1
                registry.pres_rels.append(
                    (theme_pres_rid, RT_THEME, posixpath.relpath(first_theme, "ppt"))
                )

            # Phase 5: Build presentation.xml and rels, write output
            registry.output_files[PRESENTATION_XML] = self._build_presentation_xml(registry)
            registry.output_files[PRESENTATION_RELS] = self._build_presentation_rels(registry)

            with ZipFile(target_path, "w", ZIP_DEFLATED) as out_zip:
                for filename, data in registry.output_files.items():
                    out_zip.writestr(filename, data)

        finally:
            for fz in deck_zips.values():
                fz.close()

    def _init_empty_package(self, registry: GraftRegistry, first_zip: ZipFile) -> None:
        """Create the minimal package scaffolding from the first source deck."""
        files = registry.output_files

        # Package rels
        files["_rels/.rels"] = first_zip.read("_rels/.rels")

        # docProps (app.xml, core.xml)
        for name in first_zip.namelist():
            if name.startswith("docProps/"):
                files[name] = first_zip.read(name)

        # Presentation-level support files
        for part in ("ppt/presProps.xml", "ppt/viewProps.xml", "ppt/tableStyles.xml"):
            if part in first_zip.namelist():
                files[part] = first_zip.read(part)

        # Copy presProps/viewProps/tableStyles rels if they exist
        pres_rels_raw = _parse_rels_raw(first_zip.read(PRESENTATION_RELS))
        for rid, rel_type, target, mode in pres_rels_raw:
            if mode == "External":
                continue
            if "slide" in rel_type.lower() and "master" not in rel_type.lower():
                continue
            if RT_SLIDE_MASTER in rel_type or RT_THEME in rel_type:
                continue
            # Keep non-slide, non-master rels (presProps, viewProps, tableStyles, etc.)
            resolved = posixpath.normpath(posixpath.join("ppt", target))
            if resolved in first_zip.namelist():
                files[resolved] = first_zip.read(resolved)
            registry.pres_rels.append((f"rId{registry.next_pres_rid}", rel_type, target))
            registry.next_pres_rid += 1

        # Extract slide dimensions from source presentation.xml
        pres_xml = first_zip.read(PRESENTATION_XML).decode("utf-8")
        self._sld_sz_xml = ""
        sz_match = re.search(r"<p:sldSz[^/]*/>", pres_xml)
        if sz_match:
            self._sld_sz_xml = sz_match.group(0)
        notes_sz_match = re.search(r"<p:notesSz[^/]*/>", pres_xml)
        self._notes_sz_xml = notes_sz_match.group(0) if notes_sz_match else ""

        # Initialize Content_Types with defaults
        ct_parts = [
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
            '<Default Extension="xml" ContentType="application/xml"/>',
            '<Default Extension="jpeg" ContentType="image/jpeg"/>',
            '<Default Extension="jpg" ContentType="image/jpeg"/>',
            '<Default Extension="png" ContentType="image/png"/>',
            '<Default Extension="gif" ContentType="image/gif"/>',
            '<Default Extension="emf" ContentType="image/x-emf"/>',
            '<Default Extension="wmf" ContentType="image/x-wmf"/>',
            '<Default Extension="svg" ContentType="image/svg+xml"/>',
            '<Default Extension="fntdata" ContentType="application/x-fontdata"/>',
            '<Default Extension="wdp" ContentType="image/vnd.ms-photo"/>',
            '<Default Extension="tiff" ContentType="image/tiff"/>',
            '<Default Extension="tif" ContentType="image/tiff"/>',
            '<Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.oleObject"/>',
            '<Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/>',
        ]
        # Add overrides for scaffold parts
        scaffold_overrides = [
            (
                "/ppt/presentation.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
            ),
            (
                "/ppt/presProps.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.presProps+xml",
            ),
            (
                "/ppt/viewProps.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml",
            ),
            (
                "/ppt/tableStyles.xml",
                "application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml",
            ),
        ]
        for part_name, content_type in scaffold_overrides:
            ct_parts.append(f'<Override PartName="{part_name}" ContentType="{content_type}"/>')
        # docProps overrides
        if "docProps/core.xml" in files:
            ct_parts.append(
                '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
            )
        if "docProps/app.xml" in files:
            ct_parts.append(
                '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
            )
        ct_parts.append("</Types>")
        files[CONTENT_TYPES_XML] = "\n".join(ct_parts).encode("utf-8")

    def _resolve_slide_dependency(
        self, deck_path: str, fzip: ZipFile, slide_number: int
    ) -> SlideDependency:
        """Trace slide → layout → master → theme chain."""
        slide_rels_path = f"ppt/slides/_rels/slide{slide_number}.xml.rels"
        layout_path = "ppt/slideLayouts/slideLayout1.xml"  # fallback

        if slide_rels_path in fzip.namelist():
            for _, rel_type, target, _ in _parse_rels_raw(fzip.read(slide_rels_path)):
                if RT_SLIDE_LAYOUT in rel_type:
                    layout_path = posixpath.normpath(posixpath.join("ppt/slides", target))
                    break

        master_path = "ppt/slideMasters/slideMaster1.xml"  # fallback
        layout_rels_path = (
            layout_path.replace("ppt/slideLayouts/", "ppt/slideLayouts/_rels/") + ".rels"
        )
        if layout_rels_path in fzip.namelist():
            for _, rel_type, target, _ in _parse_rels_raw(fzip.read(layout_rels_path)):
                if RT_SLIDE_MASTER in rel_type:
                    master_path = posixpath.normpath(posixpath.join("ppt/slideLayouts", target))
                    break

        theme_path = "ppt/theme/theme1.xml"  # fallback
        master_rels_path = (
            master_path.replace("ppt/slideMasters/", "ppt/slideMasters/_rels/") + ".rels"
        )
        if master_rels_path in fzip.namelist():
            for _, rel_type, target, _ in _parse_rels_raw(fzip.read(master_rels_path)):
                if RT_THEME in rel_type:
                    theme_path = posixpath.normpath(posixpath.join("ppt/slideMasters", target))
                    break

        return SlideDependency(
            deck_path=deck_path,
            slide_number=slide_number,
            layout_path=layout_path,
            master_path=master_path,
            theme_path=theme_path,
        )

    def _graft_theme(
        self, registry: GraftRegistry, fzip: ZipFile, deck_path: str, src_theme_path: str
    ) -> str:
        """Graft a theme into the output. Returns dst path. Deduplicates by source and hash."""
        source_key = (deck_path, src_theme_path)
        if source_key in registry.themes_by_source:
            return registry.themes_by_source[source_key]

        theme_bytes = fzip.read(src_theme_path)
        content_hash = _sha256(theme_bytes)

        if content_hash in registry.themes_by_hash:
            dst = registry.themes_by_hash[content_hash]
            registry.themes_by_source[source_key] = dst
            return dst

        dst = f"ppt/theme/theme{registry.next_theme_num}.xml"
        registry.next_theme_num += 1
        registry.output_files[dst] = theme_bytes
        self._add_content_type(
            registry.output_files,
            f"/{dst}",
            "application/vnd.openxmlformats-officedocument.theme+xml",
        )

        registry.themes_by_hash[content_hash] = dst
        registry.themes_by_source[source_key] = dst
        return dst

    def _graft_master(
        self,
        registry: GraftRegistry,
        fzip: ZipFile,
        deck_path: str,
        src_master_path: str,
        theme_dst: str,
    ) -> str:
        """Graft a master into the output. Returns dst path. Preserves original rIds."""
        source_key = (deck_path, src_master_path)
        if source_key in registry.masters_by_source:
            return registry.masters_by_source[source_key]

        master_bytes = fzip.read(src_master_path)
        theme_hash = _sha256(registry.output_files[theme_dst])
        composite_hash = _sha256(master_bytes + b"|" + theme_hash.encode())

        if composite_hash in registry.masters_by_hash:
            dst = registry.masters_by_hash[composite_hash]
            registry.masters_by_source[source_key] = dst
            return dst

        dst = f"ppt/slideMasters/slideMaster{registry.next_master_num}.xml"
        registry.next_master_num += 1
        registry.output_files[dst] = master_bytes

        # Initialize master rels tracking
        registry.master_layout_entries[dst] = []
        registry.master_rels[dst] = []

        # Parse source master rels — preserve original rIds, only retarget paths
        master_rels_path = (
            src_master_path.replace("ppt/slideMasters/", "ppt/slideMasters/_rels/") + ".rels"
        )
        max_rid = 0
        if master_rels_path in fzip.namelist():
            for old_rid, rel_type, target, mode in _parse_rels_raw(fzip.read(master_rels_path)):
                rid_num = re.search(r"\d+", old_rid)
                if rid_num:
                    max_rid = max(max_rid, int(rid_num.group()))

                if mode == "External":
                    registry.master_rels[dst].append((old_rid, rel_type, target))
                elif RT_THEME in rel_type:
                    # Retarget to grafted theme, keep original rId
                    registry.master_rels[dst].append(
                        (old_rid, rel_type, posixpath.relpath(theme_dst, "ppt/slideMasters"))
                    )
                elif RT_SLIDE_LAYOUT in rel_type:
                    # Skip layout rels — we'll add only needed ones later
                    pass
                else:
                    # Media/other — copy file, keep original rId
                    src_resolved = posixpath.normpath(posixpath.join("ppt/slideMasters", target))
                    new_path = self._graft_media_file(registry, fzip, src_resolved)
                    if new_path:
                        registry.master_rels[dst].append(
                            (old_rid, rel_type, posixpath.relpath(new_path, "ppt/slideMasters"))
                        )

        registry.master_next_rid[dst] = max_rid + 1

        self._add_content_type(
            registry.output_files,
            f"/{dst}",
            "application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml",
        )

        # Register master in presentation
        master_pres_rid = f"rId{registry.next_pres_rid}"
        registry.next_pres_rid += 1
        registry.pres_rels.append((master_pres_rid, RT_SLIDE_MASTER, posixpath.relpath(dst, "ppt")))
        registry.master_id_entries.append(
            f'<p:sldMasterId id="{registry.next_master_id}" r:id="{master_pres_rid}"/>'
        )
        registry.next_master_id += 1

        registry.masters_by_hash[composite_hash] = dst
        registry.masters_by_source[source_key] = dst
        return dst

    def _graft_layout(
        self,
        registry: GraftRegistry,
        fzip: ZipFile,
        deck_path: str,
        src_layout_path: str,
        master_dst: str,
    ) -> str:
        """Graft a layout into the output. Returns dst path. Preserves original rIds."""
        source_key = (deck_path, src_layout_path)
        if source_key in registry.layouts_by_source:
            return registry.layouts_by_source[source_key]

        layout_bytes = fzip.read(src_layout_path)
        master_hash = _sha256(registry.output_files[master_dst])
        composite_hash = _sha256(layout_bytes + b"|" + master_hash.encode())

        if composite_hash in registry.layouts_by_hash:
            dst = registry.layouts_by_hash[composite_hash]
            registry.layouts_by_source[source_key] = dst
            return dst

        dst = f"ppt/slideLayouts/slideLayout{registry.next_layout_num}.xml"
        registry.next_layout_num += 1
        registry.output_files[dst] = layout_bytes

        # Parse source layout rels — preserve original rIds, only retarget paths
        layout_rels: list[tuple[str, str, str]] = []
        layout_src_rels_path = (
            src_layout_path.replace("ppt/slideLayouts/", "ppt/slideLayouts/_rels/") + ".rels"
        )
        if layout_src_rels_path in fzip.namelist():
            for old_rid, rel_type, target, mode in _parse_rels_raw(fzip.read(layout_src_rels_path)):
                if mode == "External":
                    layout_rels.append((old_rid, rel_type, target))
                    continue
                if RT_SLIDE_MASTER in rel_type:
                    # Retarget to grafted master, keep original rId
                    layout_rels.append(
                        (old_rid, rel_type, posixpath.relpath(master_dst, "ppt/slideLayouts"))
                    )
                else:
                    # Media/other — copy file, keep original rId
                    src_resolved = posixpath.normpath(posixpath.join("ppt/slideLayouts", target))
                    new_path = self._graft_media_file(registry, fzip, src_resolved)
                    if new_path:
                        layout_rels.append(
                            (old_rid, rel_type, posixpath.relpath(new_path, "ppt/slideLayouts"))
                        )

        # Write layout rels
        rels_path = f"ppt/slideLayouts/_rels/slideLayout{registry.next_layout_num - 1}.xml.rels"
        registry.output_files[rels_path] = _make_rels_xml(layout_rels)

        # Register layout in parent master's rels and layout list
        layout_rid = f"rId{registry.master_next_rid[master_dst]}"
        registry.master_next_rid[master_dst] += 1
        registry.master_rels[master_dst].append(
            (layout_rid, RT_SLIDE_LAYOUT, posixpath.relpath(dst, "ppt/slideMasters"))
        )
        registry.master_layout_entries[master_dst].append((dst, layout_rid))

        self._add_content_type(
            registry.output_files,
            f"/{dst}",
            "application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml",
        )

        registry.layouts_by_hash[composite_hash] = dst
        registry.layouts_by_source[source_key] = dst
        return dst

    def _graft_slide(
        self, registry: GraftRegistry, fzip: ZipFile, slide_number: int, layout_dst: str
    ) -> str:
        """Graft a slide into the output. Never deduplicated. Preserves original rIds."""
        src_slide = f"ppt/slides/slide{slide_number}.xml"
        dst_slide = f"ppt/slides/slide{registry.next_slide_num}.xml"
        registry.next_slide_num += 1

        registry.output_files[dst_slide] = fzip.read(src_slide)

        # Parse source slide rels — preserve original rIds, only retarget paths
        slide_rels: list[tuple[str, str, str]] = []
        src_rels_path = f"ppt/slides/_rels/slide{slide_number}.xml.rels"
        if src_rels_path in fzip.namelist():
            for old_rid, rel_type, target, mode in _parse_rels_raw(fzip.read(src_rels_path)):
                if mode == "External":
                    # Hyperlinks, etc. — keep as-is with original rId
                    slide_rels.append((old_rid, rel_type, target))
                    continue
                if RT_SLIDE_LAYOUT in rel_type:
                    # Retarget to grafted layout, keep original rId
                    slide_rels.append(
                        (old_rid, rel_type, posixpath.relpath(layout_dst, "ppt/slides"))
                    )
                elif "notesSlide" in rel_type:
                    continue
                else:
                    # Media/charts/etc. — copy file, keep original rId
                    src_resolved = posixpath.normpath(posixpath.join("ppt/slides", target))
                    new_path = self._graft_media_file(registry, fzip, src_resolved)
                    if new_path:
                        slide_rels.append(
                            (old_rid, rel_type, posixpath.relpath(new_path, "ppt/slides"))
                        )

        # Write slide rels
        slide_num = registry.next_slide_num - 1
        rels_path = f"ppt/slides/_rels/slide{slide_num}.xml.rels"
        registry.output_files[rels_path] = _make_rels_xml(slide_rels)

        # Register slide in presentation
        slide_pres_rid = f"rId{registry.next_pres_rid}"
        registry.next_pres_rid += 1
        registry.pres_rels.append((slide_pres_rid, RT_SLIDE, posixpath.relpath(dst_slide, "ppt")))
        registry.sld_id_entries.append(
            f'<p:sldId id="{registry.next_sld_id}" r:id="{slide_pres_rid}"/>'
        )
        registry.next_sld_id += 1

        self._add_content_type(
            registry.output_files,
            f"/{dst_slide}",
            "application/vnd.openxmlformats-officedocument.presentationml.slide+xml",
        )

        return dst_slide

    def _graft_media_file(
        self, registry: GraftRegistry, fzip: ZipFile, src_path: str
    ) -> str | None:
        """Copy a media/embedded file into the output, deduplicating by content hash."""
        try:
            src_blob = fzip.read(src_path)
        except KeyError:
            return None

        content_hash = _sha256(src_blob)
        if content_hash in registry.media_by_hash:
            return registry.media_by_hash[content_hash]

        ext = src_path.rsplit(".", 1)[-1] if "." in src_path else "bin"

        # Determine target directory based on source location
        if "media/" in src_path:
            base_dir = "ppt/media"
            prefix = "image"
        elif "charts/" in src_path:
            base_dir = "ppt/charts"
            prefix = "chart"
        elif "embeddings/" in src_path:
            base_dir = "ppt/embeddings"
            prefix = "oleObject"
        elif "diagrams/" in src_path:
            base_dir = "ppt/diagrams"
            prefix = "diagram"
        else:
            base_dir = "ppt/media"
            prefix = "media"

        counter_key = f"{base_dir}/{prefix}"
        if counter_key not in registry.next_media_num:
            registry.next_media_num[counter_key] = 1
        num = registry.next_media_num[counter_key]
        dst = f"{base_dir}/{prefix}{num}.{ext}"
        while dst in registry.output_files:
            num += 1
            dst = f"{base_dir}/{prefix}{num}.{ext}"
        registry.next_media_num[counter_key] = num + 1

        registry.output_files[dst] = src_blob
        registry.media_by_hash[content_hash] = dst

        # Add content-type override for non-media parts that need explicit registration
        ct_map = {
            "bin": "application/vnd.openxmlformats-officedocument.oleObject",
            "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "xml": "application/xml",
        }
        if "charts/" in dst:
            self._add_content_type(
                registry.output_files,
                f"/{dst}",
                "application/vnd.openxmlformats-officedocument.drawingml.chart+xml",
            )
        elif "embeddings/" in dst and ext in ct_map:
            self._add_content_type(registry.output_files, f"/{dst}", ct_map[ext])
        elif "diagrams/" in dst:
            self._add_content_type(registry.output_files, f"/{dst}", "application/xml")

        return dst

    def _patch_master_layout_list(self, registry: GraftRegistry, master_dst: str) -> None:
        """Rewrite the master's XML to only reference grafted layouts in its sldLayoutIdLst."""
        master_xml = registry.output_files[master_dst].decode("utf-8")
        layout_entries = registry.master_layout_entries.get(master_dst, [])

        if not layout_entries:
            # Remove sldLayoutIdLst entirely
            master_xml = re.sub(
                r"<p:sldLayoutIdLst>.*?</p:sldLayoutIdLst>", "", master_xml, flags=re.DOTALL
            )
        else:
            # Build new sldLayoutIdLst with globally unique IDs
            entries_xml = ""
            for _, layout_rid in layout_entries:
                entries_xml += (
                    f'<p:sldLayoutId id="{registry.next_layout_id}" r:id="{layout_rid}"/>'
                )
                registry.next_layout_id += 1

            new_list = f"<p:sldLayoutIdLst>{entries_xml}</p:sldLayoutIdLst>"

            existing = re.search(r"<p:sldLayoutIdLst>.*?</p:sldLayoutIdLst>", master_xml, re.DOTALL)
            if existing:
                master_xml = (
                    master_xml[: existing.start()] + new_list + master_xml[existing.end() :]
                )
            else:
                # Insert after <p:cSld> closing or at a reasonable location
                insert_pos = master_xml.find("</p:cSld>")
                if insert_pos != -1:
                    insert_pos += len("</p:cSld>")
                    master_xml = master_xml[:insert_pos] + new_list + master_xml[insert_pos:]

        registry.output_files[master_dst] = master_xml.encode("utf-8")

    def _build_presentation_xml(self, registry: GraftRegistry) -> bytes:
        """Build the final presentation.xml from registry state."""
        # Namespace declarations
        ns = (
            'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
        )

        sld_master_list = (
            "<p:sldMasterIdLst>" + "".join(registry.master_id_entries) + "</p:sldMasterIdLst>"
        )
        sld_id_list = "<p:sldIdLst>" + "".join(registry.sld_id_entries) + "</p:sldIdLst>"

        sld_sz = self._sld_sz_xml or '<p:sldSz cx="12192000" cy="6858000"/>'
        notes_sz = self._notes_sz_xml or '<p:notesSz cx="6858000" cy="9144000"/>'

        xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            f'<p:presentation {ns} saveSubsetFonts="1">'
            f"{sld_master_list}"
            f"{sld_id_list}"
            f"{sld_sz}"
            f"{notes_sz}"
            "</p:presentation>"
        )
        return xml.encode("utf-8")

    def _build_presentation_rels(self, registry: GraftRegistry) -> bytes:
        """Build the final presentation.xml.rels."""
        return _make_rels_xml(registry.pres_rels)

    # ------------------------------------------------------------------
    # Single-deck fast path (perfect fidelity, unchanged)
    # ------------------------------------------------------------------

    def _copy_source_deck_subset(
        self, source_path: Path, target_path: Path, selected_slide_numbers: list[int]
    ) -> None:
        """Export a subset of slides from a single deck by pruning the original PPTX."""
        with ZipFile(source_path, "r") as source_zip:
            pres_xml = source_zip.read(PRESENTATION_XML).decode("utf-8")
            pres_rels = source_zip.read(PRESENTATION_RELS).decode("utf-8")

            keep_targets = {f"slides/slide{n}.xml" for n in selected_slide_numbers}
            ordered_targets = [f"slides/slide{n}.xml" for n in selected_slide_numbers]

            # Find rIds for selected slides
            keep_rids: list[str] = []
            target_to_rid: dict[str, str] = {}
            for m in re.finditer(
                r'<Relationship[^>]*Id="([^"]*)"[^>]*Target="([^"]*)"[^>]*/>', pres_rels
            ):
                rid, target = m.group(1), m.group(2)
                if target in keep_targets:
                    target_to_rid[target] = rid
            keep_rids = [target_to_rid[t] for t in ordered_targets if t in target_to_rid]
            keep_rid_set = set(keep_rids)

            # Remove non-selected slide rels
            for m in re.finditer(
                r'<Relationship[^>]*Id="([^"]*)"[^>]*Type="[^"]*relationships/slide"[^>]*Target="([^"]*)"[^>]*/>',
                pres_rels,
            ):
                rid, target = m.group(1), m.group(2)
                if rid not in keep_rid_set and "slideMaster" not in target:
                    pres_rels = pres_rels.replace(m.group(0), "")

            # Rebuild sldIdLst in the correct order
            match = re.search(r"<p:sldIdLst>(.*?)</p:sldIdLst>", pres_xml, re.DOTALL)
            if match:
                entries = re.findall(r"<p:sldId\s+[^>]*/>", match.group(1))
                rid_to_entry = {}
                for entry in entries:
                    rid_m = re.search(r'r:id="([^"]*)"', entry)
                    if rid_m:
                        rid_to_entry[rid_m.group(1)] = entry

                ordered_entries = [rid_to_entry[rid] for rid in keep_rids if rid in rid_to_entry]
                new_list = "<p:sldIdLst>" + "".join(ordered_entries) + "</p:sldIdLst>"
                pres_xml = pres_xml[: match.start()] + new_list + pres_xml[match.end() :]

            with ZipFile(target_path, "w", ZIP_DEFLATED) as target_zip:
                for item in source_zip.infolist():
                    if item.filename == PRESENTATION_XML:
                        target_zip.writestr(item, pres_xml.encode("utf-8"))
                    elif item.filename == PRESENTATION_RELS:
                        target_zip.writestr(item, pres_rels.encode("utf-8"))
                    else:
                        target_zip.writestr(item, source_zip.read(item.filename))

    # ------------------------------------------------------------------
    # Shared helpers
    # ------------------------------------------------------------------

    def _resolve_source_path(self, source_deck: SourceDeck) -> Path:
        source_file = source_deck.source_file if source_deck else None
        if source_file is None:
            raise RuntimeError("The selected slide source deck is missing its original file.")
        source_path = Path(source_file.storage_path)
        if not source_path.is_absolute():
            source_path = Path.cwd() / source_path
        if not source_path.exists():
            raise RuntimeError(f"Original PPTX file missing: {source_path}")
        return source_path

    def _load_assets(self, asset_ids: list[str]) -> list[SlideAsset]:
        if not asset_ids:
            return []
        statement = (
            select(SlideAsset)
            .where(SlideAsset.id.in_(asset_ids))
            .options(selectinload(SlideAsset.source_deck).selectinload(SourceDeck.source_file))
        )
        by_id = {asset.id: asset for asset in self.db.scalars(statement).all()}
        return [by_id[asset_id] for asset_id in asset_ids if asset_id in by_id]

    @staticmethod
    def _add_content_type(files: dict[str, bytes], part_name: str, content_type: str) -> None:
        """Add a content type override via string insertion."""
        ct_raw = files[CONTENT_TYPES_XML].decode("utf-8")
        if part_name in ct_raw:
            return
        override = f'<Override PartName="{part_name}" ContentType="{content_type}"/>'
        ct_raw = ct_raw.replace("</Types>", f"{override}\n</Types>")
        files[CONTENT_TYPES_XML] = ct_raw.encode("utf-8")
