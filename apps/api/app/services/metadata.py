from __future__ import annotations

import re
from dataclasses import dataclass, field

from app.services.ai import AiProvider, SlideMetadataInput
from app.services.slide_extraction import ExtractedSlide


@dataclass(frozen=True)
class SlideMetadata:
    title: str
    summary: str
    taxonomy_category: str
    proposal_archetype: str
    domain: str
    platform: str
    editability_score: str
    slide_type: str | None = None
    solution_plan_layer: str | None = None
    section_context: str | None = None
    confidence_score: float | None = None
    classification_reason: str | None = None
    needs_review: bool = False
    tags: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class SlideSignals:
    slide_number: int
    title: str
    normalized_title: str
    normalized_text: str
    lines: list[str]
    word_count: int
    slide_type: str
    section_context: str | None
    confidence: float
    reason: str
    needs_review: bool = False


class MetadataService:
    """Hybrid metadata engine for deterministic structure + semantic rules.

    This intentionally keeps AI behind the provider boundary. The deterministic layer handles
    obvious structure, section context, and consulting proposal vocabulary so search is useful
    before a production LLM classifier is wired in.
    """

    SECTION_OPENER_WORD_LIMIT = 18

    def __init__(self, ai_provider: AiProvider) -> None:
        self.ai_provider = ai_provider

    def classify_deck(
        self,
        slides: list[ExtractedSlide],
        *,
        deck_name: str,
        client_name: str | None,
    ) -> list[SlideMetadata]:
        section_context: str | None = None
        agenda_sections = self._extract_agenda_sections(slides)
        classified: list[SlideMetadata] = []

        for slide in slides:
            lines = self._non_empty_lines(slide.text)
            title = self._clean_title(lines[0] if lines else f"Slide {slide.slide_number}")
            normalized_text = self._normalize(slide.text)
            normalized_title = self._normalize(title)
            word_count = len(slide.text.split())

            slide_type = self._detect_slide_type(
                slide.slide_number,
                title,
                normalized_title,
                normalized_text,
                lines,
                word_count,
            )
            if slide_type == "Section opener":
                title = self._section_title(lines)
                normalized_title = self._normalize(title)
            if slide_type == "Agenda":
                category = "Agenda"
                effective_section = None
                reason = "Detected agenda/table-of-contents structure."
                confidence = 0.96
            elif slide_type == "Title slide":
                category = "Title slide"
                effective_section = None
                reason = "First slide with proposal/deck title pattern."
                confidence = 0.95
            else:
                if slide_type == "Section opener":
                    section_context = title
                    effective_section = title
                else:
                    effective_section = self._matching_agenda_section(normalized_title, agenda_sections) or section_context

                category, confidence, reason = self._classify_content(
                    normalized_title=normalized_title,
                    normalized_text=normalized_text,
                    slide_type=slide_type,
                    section_context=effective_section,
                )

            parser_needs_review = confidence < 0.72
            if section_context and slide_type != "Section opener":
                if self._section_conflicts_with_category(section_context, category, normalized_text):
                    parser_needs_review = True
                    reason = f"{reason} Section context may not match the slide content."

            semantic = self.ai_provider.classify_slide(slide.text, slide.slide_number)
            model_metadata = self.ai_provider.classify_slide_metadata(
                SlideMetadataInput(
                    deck_name=deck_name,
                    client_name=client_name,
                    agenda_sections=agenda_sections,
                    slide_number=slide.slide_number,
                    title=title,
                    slide_text=slide.text,
                    parser_slide_type=slide_type,
                    parser_category=category,
                    parser_section_context=effective_section,
                    parser_confidence=confidence,
                    parser_reason=reason,
                    parser_needs_review=parser_needs_review,
                )
            )
            tags = self._tags(
                slide_type=model_metadata.slide_type,
                category=model_metadata.content_category,
                title=title,
                section_context=model_metadata.section_context,
                client_name=client_name,
                deck_name=deck_name,
                normalized_text=normalized_text,
                confidence=model_metadata.confidence_score,
                needs_review=model_metadata.needs_review,
                reason=model_metadata.classification_reason,
                solution_plan_layer=model_metadata.solution_plan_layer,
                model_tags=model_metadata.tags,
            )

            classified.append(
                SlideMetadata(
                    title=title[:120],
                    summary=semantic.summary,
                    taxonomy_category=model_metadata.content_category,
                    proposal_archetype=self._proposal_archetype(deck_name, normalized_text),
                    domain=self._domain(deck_name, normalized_text),
                    platform=self._platform(deck_name, normalized_text),
                    editability_score=self._editability_score(slide_type, category),
                    slide_type=model_metadata.slide_type,
                    solution_plan_layer=model_metadata.solution_plan_layer,
                    section_context=model_metadata.section_context,
                    confidence_score=model_metadata.confidence_score,
                    classification_reason=model_metadata.classification_reason,
                    needs_review=model_metadata.needs_review,
                    tags=tags,
                )
            )

        return classified

    def _detect_slide_type(
        self,
        slide_number: int,
        title: str,
        normalized_title: str,
        normalized_text: str,
        lines: list[str],
        word_count: int,
    ) -> str:
        if slide_number == 1 and word_count <= 55:
            return "Title slide"
        if self._is_agenda(normalized_title, normalized_text, lines):
            return "Agenda"
        if self._is_closing(normalized_text):
            return "Closing"
        if self._is_section_opener(normalized_title, lines, word_count):
            return "Section opener"
        return "Content slide"

    def _classify_content(
        self,
        *,
        normalized_title: str,
        normalized_text: str,
        slide_type: str,
        section_context: str | None,
    ) -> tuple[str, float, str]:
        haystack = f"{normalized_title} {normalized_text}"

        if self._is_closing(haystack):
            return "Closing / legal", 0.95, "Detected closing/legal language."
        if self._contains(haystack, "agenda", "contents", "table of contents"):
            return "Agenda", 0.92, "Detected agenda language."
        if self._contains(haystack, "understanding of the scope", "our understanding", "client context", "business context"):
            return "Client understanding", 0.92, "Detected client-understanding proposal language."
        if self._contains(haystack, "scope", "in scope", "out of scope", "requirements", "current state", "future state"):
            return "Scope / requirements", 0.88, "Detected scope or requirement language."
        if self._contains(haystack, "methodology", "delivery methodology", "proven delivery", "approach", "ways of working"):
            return "Methodology", 0.88, "Detected delivery methodology language."
        if self._contains(haystack, "cloud migration strategy", "migration strategy", "strategy"):
            return "Migration strategy", 0.84, "Detected migration strategy language."
        if self._contains(haystack, "commercial", "pricing", "price", "fee", "rate card", "usd", "$"):
            return "Commercials", 0.9, "Detected commercial/pricing language."
        if self._contains(haystack, "assumption", "dependency", "dependencies", "clarification"):
            return "Assumptions", 0.9, "Detected assumptions/dependencies language."
        if self._contains(haystack, "timeline", "roadmap", "go-live", "mobilization", "programme plan", "project plan"):
            return "Delivery plan", 0.84, "Detected delivery planning language."
        if self._contains(haystack, "architecture", "integration architecture", "solution design", "technical design"):
            return "Solution architecture", 0.84, "Detected architecture/design language."
        if self._contains(haystack, "case study", "credential", "qualifications", "experience", "references"):
            return "Credentials", 0.86, "Detected credentials or proof-point language."
        if self._contains(haystack, "governance", "steering committee", "operating model", "roles and responsibilities"):
            return "Governance", 0.84, "Detected governance/operating model language."
        if slide_type == "Section opener":
            inherited = self._category_from_section(section_context or normalized_title)
            return inherited, 0.78, "Detected section opener and mapped section title to category."
        return "Proposal narrative", 0.62, "No strong deterministic metadata signal found."

    def _category_from_section(self, section: str) -> str:
        normalized = self._normalize(section)
        if self._contains(normalized, "understanding", "scope", "requirements"):
            return "Client understanding"
        if self._contains(normalized, "migration strategy", "strategy"):
            return "Migration strategy"
        if self._contains(normalized, "methodology", "approach"):
            return "Methodology"
        if self._contains(normalized, "commercial", "pricing"):
            return "Commercials"
        if self._contains(normalized, "qualification", "credentials", "experience"):
            return "Credentials"
        return "Proposal narrative"

    def _tags(
        self,
        *,
        slide_type: str,
        category: str,
        title: str,
        section_context: str | None,
        client_name: str | None,
        deck_name: str,
        normalized_text: str,
        confidence: float,
        needs_review: bool,
        reason: str,
        solution_plan_layer: str | None,
        model_tags: list[str],
    ) -> list[str]:
        tags = [
            category,
            f"Slide type: {slide_type}",
            f"Confidence: {round(confidence, 2)}",
        ]
        if solution_plan_layer:
            tags.append(f"Solution plan: {solution_plan_layer}")
        if section_context:
            tags.append(f"Section: {section_context}")
        if client_name:
            tags.append(f"Client: {client_name}")
        tags.extend(model_tags)
        tags.extend(self._concept_tags(f"{self._normalize(title)} {normalized_text} {self._normalize(deck_name)}"))
        if needs_review:
            tags.append("Needs review")
        return self._normalize_tags(tags)

    def _concept_tags(self, haystack: str) -> list[str]:
        concepts = {
            "Guidewire": ("guidewire",),
            "Guidewire Cloud": ("guidewire cloud", "gw cloud"),
            "InsuranceSuite": ("insurancesuite", "insurance suite"),
            "Cloud migration": ("cloud migration", "migration"),
            "ClaimCenter": ("claimcenter", "claim center"),
            "PolicyCenter": ("policycenter", "policy center"),
            "BillingCenter": ("billingcenter", "billing center"),
            "Scope": ("scope", "in scope", "out of scope"),
            "Pricing": ("pricing", "price", "fee", "usd", "$"),
            "Methodology": ("methodology", "delivery approach", "proven delivery"),
            "Architecture": ("architecture", "integration"),
            "Roles and responsibilities": ("roles", "responsibilities", "raci"),
        }
        return [label for label, needles in concepts.items() if self._contains(haystack, *needles)]

    def _extract_agenda_sections(self, slides: list[ExtractedSlide]) -> list[str]:
        for slide in slides[:4]:
            lines = self._non_empty_lines(slide.text)
            if not lines:
                continue
            normalized = self._normalize("\n".join(lines[:12]))
            if self._is_agenda(self._normalize(lines[0]), normalized, lines):
                return [
                    self._clean_title(line)
                    for line in lines[1:12]
                    if 2 <= len(line.split()) <= 10 and not self._is_boilerplate(line)
                ]
        return []

    def _matching_agenda_section(self, normalized_title: str, agenda_sections: list[str]) -> str | None:
        for section in agenda_sections:
            normalized_section = self._normalize(section)
            if normalized_section and (
                normalized_title in normalized_section
                or normalized_section in normalized_title
                or self._shared_terms(normalized_title, normalized_section) >= 2
            ):
                return section
        return None

    def _section_conflicts_with_category(self, section_context: str, category: str, normalized_text: str) -> bool:
        section_category = self._category_from_section(section_context)
        if section_category == category:
            return False
        compatible_pairs = {
            frozenset({"Client understanding", "Scope / requirements"}),
            frozenset({"Migration strategy", "Methodology"}),
        }
        if frozenset({section_category, category}) in compatible_pairs:
            return False
        if category == "Proposal narrative" or section_category == "Proposal narrative":
            return False
        return True

    @staticmethod
    def _is_agenda(normalized_title: str, normalized_text: str, lines: list[str]) -> bool:
        if normalized_title in {"agenda", "content", "contents", "table of contents"}:
            return True
        agenda_terms = ("agenda", "content", "contents")
        return any(term in normalized_text for term in agenda_terms) and len(lines) >= 4 and len(lines) <= 16

    def _is_section_opener(self, normalized_title: str, lines: list[str], word_count: int) -> bool:
        if word_count > 80:
            return False
        if len(lines) <= 3 and word_count <= self.SECTION_OPENER_WORD_LIMIT:
            return True
        return bool(re.search(r"\b[0-9]+\b", normalized_title)) and word_count <= 35

    @staticmethod
    def _is_closing(normalized_text: str) -> bool:
        return any(term in normalized_text for term in ("thank you", "all rights reserved", "confidential"))

    @staticmethod
    def _proposal_archetype(deck_name: str, normalized_text: str) -> str:
        haystack = f"{deck_name.lower()} {normalized_text}"
        if "guidewire" in haystack or "gw cloud" in haystack:
            return "Guidewire Cloud Migration"
        return "Strategy Advisory"

    @staticmethod
    def _domain(deck_name: str, normalized_text: str) -> str:
        haystack = f"{deck_name.lower()} {normalized_text}"
        if any(term in haystack for term in ("guidewire", "claimcenter", "policycenter", "billingcenter", "insurancesuite")):
            return "Insurance"
        return "Enterprise transformation"

    @staticmethod
    def _platform(deck_name: str, normalized_text: str) -> str:
        haystack = f"{deck_name.lower()} {normalized_text}"
        if "guidewire cloud" in haystack or "gw cloud" in haystack:
            return "Guidewire Cloud"
        if "guidewire" in haystack:
            return "Guidewire"
        return "Cross-platform"

    @staticmethod
    def _editability_score(slide_type: str, category: str) -> str:
        if slide_type in {"Title slide", "Agenda", "Section opener"}:
            return "High"
        if category == "Closing / legal":
            return "Low"
        return "Medium"

    @staticmethod
    def _contains(value: str, *terms: str) -> bool:
        return any(term in value for term in terms)

    @staticmethod
    def _clean_title(value: str) -> str:
        cleaned = " ".join(value.strip().split())
        cleaned = re.sub(r"^(pwc|pricewaterhousecoopers)\s+", "", cleaned, flags=re.IGNORECASE)
        return cleaned or "Cataloged slide"

    def _section_title(self, lines: list[str]) -> str:
        title_lines: list[str] = []
        for line in lines[:3]:
            if self._is_boilerplate(line):
                continue
            title_lines.append(line)
            if len(" ".join(title_lines).split()) >= 8:
                break
        return self._clean_title(" ".join(title_lines) if title_lines else (lines[0] if lines else "Section opener"))

    @staticmethod
    def _normalize(value: str) -> str:
        return " ".join(value.lower().replace("’", "'").split())

    @staticmethod
    def _non_empty_lines(value: str) -> list[str]:
        return [line.strip() for line in value.splitlines() if line.strip()]

    @staticmethod
    def _is_boilerplate(value: str) -> bool:
        normalized = value.strip().lower()
        return normalized in {"pwc", "pricewaterhousecoopers"} or normalized.isdigit()

    @staticmethod
    def _shared_terms(first: str, second: str) -> int:
        stop = {"the", "and", "of", "for", "our", "your", "with", "to"}
        first_terms = {term for term in re.findall(r"[a-z0-9]+", first) if term not in stop}
        second_terms = {term for term in re.findall(r"[a-z0-9]+", second) if term not in stop}
        return len(first_terms.intersection(second_terms))

    @staticmethod
    def _normalize_tags(values: list[str]) -> list[str]:
        normalized: list[str] = []
        seen: set[str] = set()
        for value in values:
            tag = " ".join(value.strip().split())
            if not tag:
                continue
            key = tag.lower()
            if key in seen:
                continue
            seen.add(key)
            normalized.append(tag)
        return normalized
