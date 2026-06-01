from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class ExtractedDocument:
    title: str
    text: str
    asset_kind: str
    sheet_name: str | None = None
    row_count: int | None = None
    column_headers: list[str] | None = None
    sample_rows: list[list[str]] | None = None
    full_rows: list[list[str]] | None = None
    page_count: int | None = None


class DocumentExtractionService:
    def extract(self, path: Path) -> tuple[list[ExtractedDocument], list[str]]:
        suffix = path.suffix.lower()
        if suffix in (".xlsx", ".xls"):
            return self._extract_excel(path)
        elif suffix == ".pdf":
            return self._extract_pdf(path)
        elif suffix == ".docx":
            return self._extract_docx(path)
        elif suffix == ".txt":
            return self._extract_text(path)
        return (
            [ExtractedDocument(title=path.stem, text="", asset_kind="document")],
            [f"Unsupported format {suffix}; stored without text extraction."],
        )

    def _extract_excel(self, path: Path) -> tuple[list[ExtractedDocument], list[str]]:
        import openpyxl

        notes: list[str] = []
        docs: list[ExtractedDocument] = []

        try:
            wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        except Exception as exc:
            return [], [f"Failed to open Excel file: {exc}"]

        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            rows: list[list[str]] = []
            for row in ws.iter_rows(values_only=True):
                cells = [str(cell) if cell is not None else "" for cell in row]
                if any(c.strip() for c in cells):
                    rows.append(cells)

            if not rows:
                notes.append(f"Sheet '{sheet_name}' is empty, skipped.")
                continue

            headers = rows[0]
            data_rows = rows[1:]
            sample = data_rows[:5]

            text_parts: list[str] = []
            for data_row in data_rows:
                row_text = " | ".join(
                    f"{headers[i]}: {data_row[i]}" if i < len(headers) else data_row[i]
                    for i in range(len(data_row))
                    if data_row[i].strip()
                )
                if row_text:
                    text_parts.append(row_text)

            extracted_text = "\n".join(text_parts)
            asset_kind = "reference_data" if len(data_rows) > 2 else "spreadsheet"

            docs.append(
                ExtractedDocument(
                    title=sheet_name if len(wb.sheetnames) > 1 else path.stem,
                    text=extracted_text,
                    asset_kind=asset_kind,
                    sheet_name=sheet_name,
                    row_count=len(data_rows),
                    column_headers=headers,
                    sample_rows=sample,
                    full_rows=data_rows,
                )
            )

        wb.close()
        return docs, notes

    def _extract_pdf(self, path: Path) -> tuple[list[ExtractedDocument], list[str]]:
        import pdfplumber

        notes: list[str] = []
        text_parts: list[str] = []
        page_count = 0

        try:
            with pdfplumber.open(path) as pdf:
                page_count = len(pdf.pages)
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
        except Exception as exc:
            return [], [f"Failed to extract PDF text: {exc}"]

        extracted_text = "\n\n".join(text_parts)
        if not extracted_text.strip():
            notes.append("PDF appears to be image-only; no text extracted.")

        doc = ExtractedDocument(
            title=path.stem,
            text=extracted_text,
            asset_kind="document",
            page_count=page_count,
        )
        return [doc], notes

    def _extract_docx(self, path: Path) -> tuple[list[ExtractedDocument], list[str]]:
        import docx

        notes: list[str] = []
        text_parts: list[str] = []

        try:
            document = docx.Document(path)
            for para in document.paragraphs:
                if para.text.strip():
                    prefix = ""
                    if para.style and para.style.name and para.style.name.startswith("Heading"):
                        level = para.style.name.replace("Heading ", "").replace("Heading", "1")
                        try:
                            prefix = "#" * int(level) + " "
                        except ValueError:
                            prefix = "# "
                    text_parts.append(prefix + para.text)

            for table in document.tables:
                for row in table.rows:
                    row_text = " | ".join(
                        cell.text.strip() for cell in row.cells if cell.text.strip()
                    )
                    if row_text:
                        text_parts.append(row_text)
        except Exception as exc:
            return [], [f"Failed to extract DOCX text: {exc}"]

        extracted_text = "\n".join(text_parts)
        page_count = max(1, len(text_parts) // 30)

        doc = ExtractedDocument(
            title=path.stem,
            text=extracted_text,
            asset_kind="document",
            page_count=page_count,
        )
        return [doc], notes

    def _extract_text(self, path: Path) -> tuple[list[ExtractedDocument], list[str]]:
        try:
            text = path.read_text(encoding="utf-8", errors="replace")
        except Exception as exc:
            return [], [f"Failed to read text file: {exc}"]

        doc = ExtractedDocument(
            title=path.stem,
            text=text,
            asset_kind="document",
        )
        return [doc], []
