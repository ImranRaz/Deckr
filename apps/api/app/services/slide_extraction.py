from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class ExtractedSlide:
    slide_number: int
    text: str
    thumbnail_path: str | None = None


class SlideExtractionService:
    """Extract slide-level text and thumbnail references from uploaded proposal decks."""

    def extract_deck(self, path: Path) -> tuple[list[ExtractedSlide], list[str]]:
        if path.suffix.lower() != ".pptx":
            return (
                [
                    ExtractedSlide(
                        slide_number=1,
                        text=f"Uploaded source file {path.name}. Non-PPTX slide extraction is queued for MVP 1B.",
                    )
                ],
                ["Non-PPTX file stored. Slide extraction is currently implemented for PPTX only."],
            )

        try:
            from pptx import Presentation
        except ImportError:
            return (
                [ExtractedSlide(slide_number=1, text=f"Deck {path.name}")],
                ["python-pptx is not installed. Install API requirements to enable PPTX extraction."],
            )

        presentation = Presentation(path)
        slides: list[ExtractedSlide] = []
        for index, slide in enumerate(presentation.slides, start=1):
            text_runs: list[str] = []
            for shape in slide.shapes:
                if getattr(shape, "has_text_frame", False):
                    text_runs.extend(
                        paragraph.text
                        for paragraph in shape.text_frame.paragraphs
                        if paragraph.text.strip()
                    )
            text = "\n".join(text_runs).strip() or f"Slide {index}"
            slides.append(ExtractedSlide(slide_number=index, text=text))

        notes = [
            "PPTX text extracted. Thumbnail rendering is scaffolded for the next processing pass."
        ]
        return slides, notes

