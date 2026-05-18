from __future__ import annotations

from dataclasses import dataclass


SOLUTION_PLAN_LAYERS = [
    "Vision",
    "Capabilities and Benefits",
    "Business & Solution Architectures",
    "Solution Components and Scope",
    "Effort Estimates and Assumptions",
    "Methodology and Tools",
    "Delivery Approach and Schedule",
    "Governance, Roles and Responsibilities",
    "Resource Plan",
    "Price and Commercial Offer",
]


@dataclass(frozen=True)
class SlideClassification:
    title: str
    summary: str
    taxonomy_category: str
    proposal_archetype: str
    domain: str
    platform: str
    editability_score: str


@dataclass(frozen=True)
class SlideMetadataInput:
    deck_name: str
    client_name: str | None
    agenda_sections: list[str]
    slide_number: int
    title: str
    slide_text: str
    parser_slide_type: str
    parser_category: str
    parser_section_context: str | None
    parser_confidence: float
    parser_reason: str
    parser_needs_review: bool


@dataclass(frozen=True)
class SlideMetadataClassification:
    slide_type: str
    solution_plan_layer: str | None
    content_category: str
    section_context: str | None
    confidence_score: float
    needs_review: bool
    classification_reason: str
    tags: list[str]


class AiProvider:
    """Provider-agnostic contract for DECKR intelligence features."""

    def classify_slide(self, slide_text: str, slide_number: int) -> SlideClassification:
        raise NotImplementedError

    def classify_slide_metadata(self, metadata_input: SlideMetadataInput) -> SlideMetadataClassification:
        raise NotImplementedError

    def summarize_slide(self, slide_text: str) -> str:
        raise NotImplementedError

    def generate_rfp_brief(self, rfp_text: str) -> str:
        raise NotImplementedError

    def generate_clarification_questions(self, rfp_text: str) -> list[dict[str, str]]:
        raise NotImplementedError

    def generate_storyboard(self, pursuit_name: str, rfp_brief: str, slide_count: int) -> list[dict[str, str]]:
        raise NotImplementedError

    def recommend_slides(self, brief: str, available_slide_ids: list[str]) -> list[str]:
        raise NotImplementedError


class MockAiProvider(AiProvider):
    """Deterministic MVP provider.

    Local metadata model for environments where external LLM calls are unavailable.

    TODO: Replace this with an implementation backed by the selected enterprise LLM
    provider or a hosted local model. Keep the structured input/output contract stable.
    """

    def classify_slide(self, slide_text: str, slide_number: int) -> SlideClassification:
        lines = self._non_empty_lines(slide_text)
        first_line = lines[0].lower() if lines else ""
        word_count = len(slide_text.split())
        normalized = slide_text.lower()
        if self._looks_like_title_slide(slide_number, word_count, normalized):
            category = "Title slide"
        elif "thank you" in normalized or "all rights reserved" in normalized or "confidential" in normalized:
            category = "Closing / legal"
        elif first_line.startswith("executive summary") or (slide_number <= 2 and "executive summary" in normalized):
            category = "Executive summary"
        elif first_line.startswith("assumption"):
            category = "Assumptions"
        elif any(term in normalized for term in ("commercial", "pricing", "price", "fee", "rate card", "$", "usd")):
            category = "Commercials"
        elif any(term in normalized for term in ("timeline", "roadmap", "delivery plan", "go-live", "mobilization", "programme")):
            category = "Delivery plan"
        elif "case study" in normalized or "credential" in normalized:
            category = "Credentials"
        elif "architecture" in normalized or "platform" in normalized:
            category = "Solution architecture"
        elif word_count <= 14 and slide_number > 1 and len(lines) <= 3:
            category = "Section divider"
        else:
            category = "Proposal narrative"

        archetype = "Guidewire Cloud Migration" if "guidewire" in normalized else "Strategy Advisory"
        title = self._first_line(slide_text) or f"Reusable slide {slide_number}"
        return SlideClassification(
            title=title[:120],
            summary=self.summarize_slide(slide_text),
            taxonomy_category=category,
            proposal_archetype=archetype,
            domain="Insurance" if "guidewire" in normalized else "Enterprise transformation",
            platform="Guidewire" if "guidewire" in normalized else "Cross-platform",
            editability_score=self._editability_score_for(category),
        )

    def summarize_slide(self, slide_text: str) -> str:
        cleaned = " ".join(slide_text.split())
        if not cleaned:
            return "Slide cataloged with limited extractable text. Review thumbnail/source deck."
        return cleaned[:220] + ("..." if len(cleaned) > 220 else "")

    def classify_slide_metadata(self, metadata_input: SlideMetadataInput) -> SlideMetadataClassification:
        title = metadata_input.title
        normalized_title = self._normalize(title)
        normalized_text = self._normalize(metadata_input.slide_text)
        haystack = f"{normalized_title} {normalized_text}"

        if metadata_input.parser_slide_type == "Title slide":
            return self._structured_result(
                metadata_input,
                content_category="Title slide",
                solution_plan_layer=None,
                confidence=0.96,
                reason="Local model detected first-slide title/proposal cover structure.",
                extra_tags=["Cover slide", "Opening slide"],
            )
        if metadata_input.parser_slide_type == "Agenda":
            return self._structured_result(
                metadata_input,
                content_category="Agenda",
                solution_plan_layer=None,
                confidence=0.97,
                reason="Local model detected agenda/table-of-contents structure.",
                extra_tags=["Table of contents"],
            )
        if self._contains(haystack, "thank you", "all rights reserved", "confidential"):
            return self._structured_result(
                metadata_input,
                content_category="Closing / legal",
                solution_plan_layer=None,
                confidence=0.94,
                reason="Local model detected closing or legal disclaimer content.",
                extra_tags=["Closing slide", "Legal disclaimer"],
            )

        layer, layer_confidence, layer_reason = self._solution_plan_layer(haystack)
        category, category_confidence, category_reason = self._content_category(haystack, layer)
        confidence = round(min(max(layer_confidence, category_confidence), 0.98), 2)
        reason = f"{category_reason} {layer_reason}".strip()

        if metadata_input.parser_slide_type == "Section opener":
            confidence = max(confidence, 0.82)
            reason = f"Section opener mapped through title semantics. {reason}".strip()

        section_context = metadata_input.parser_section_context
        needs_review = metadata_input.parser_needs_review or confidence < 0.72
        if section_context and not self._section_matches_layer(section_context, layer, category):
            needs_review = True
            reason = f"{reason} Section context differs from slide-level content."

        tags = [
            category,
            f"Solution plan: {layer}" if layer else "",
            *self._concept_tags(haystack),
        ]
        return self._structured_result(
            metadata_input,
            content_category=category,
            solution_plan_layer=layer,
            confidence=confidence,
            reason=reason,
            section_context=section_context,
            needs_review=needs_review,
            extra_tags=tags,
        )

    def generate_rfp_brief(self, rfp_text: str) -> str:
        cleaned = " ".join(rfp_text.split())
        if not cleaned:
            return "RFP brief pending. Upload source documents with extractable text."
        return (
            "Initial RFP brief: the pursuit requires a structured proposal response, reusable "
            f"proof points, delivery approach, and compliant storyboard. Source signal: {cleaned[:360]}"
        )

    def generate_clarification_questions(self, rfp_text: str) -> list[dict[str, str]]:
        return [
            {
                "question": "Which incumbent platforms and integration constraints should the proposal assume?",
                "rationale": "Platform assumptions materially affect solution architecture slides and delivery phasing.",
            },
            {
                "question": "Are there mandatory proposal templates, page limits, or evaluation weightings?",
                "rationale": "Template and scoring constraints determine storyboard structure before shell generation.",
            },
            {
                "question": "Which client stakeholders will participate in oral presentations or demos?",
                "rationale": "Audience composition guides which reusable credentials and proof points should be prioritized.",
            },
        ]

    def generate_storyboard(self, pursuit_name: str, rfp_brief: str, slide_count: int) -> list[dict[str, str]]:
        backbone = [
            ("Executive summary", "Establish win theme, client outcomes, and differentiated approach."),
            ("Client context", "Show understanding of business drivers, constraints, and decision criteria."),
            ("Recommended solution", "Frame the proposed operating and technology solution."),
            ("Delivery roadmap", "Sequence mobilization, implementation waves, governance, and outcomes."),
            ("Relevant credentials", "Reuse approved case studies and proof points."),
            ("Commercial and next steps", "Summarize assumptions, dependencies, and proposal close."),
        ]
        slides = []
        for index in range(slide_count):
            title, intent = backbone[index] if index < len(backbone) else (
                f"Supporting section {index + 1}",
                "Add a reusable slide that supports the proposal narrative.",
            )
            slides.append(
                {
                    "title": title,
                    "intent": intent,
                    "speaker_notes": f"Generated from pursuit '{pursuit_name}'. Validate against the RFP brief.",
                }
            )
        return slides

    def recommend_slides(self, brief: str, available_slide_ids: list[str]) -> list[str]:
        return available_slide_ids[:8]

    def _structured_result(
        self,
        metadata_input: SlideMetadataInput,
        *,
        content_category: str,
        solution_plan_layer: str | None,
        confidence: float,
        reason: str,
        section_context: str | None | object = None,
        needs_review: bool | None = None,
        extra_tags: list[str] | None = None,
    ) -> SlideMetadataClassification:
        effective_section = (
            metadata_input.parser_section_context
            if section_context is None
            else section_context
        )
        tags = [
            content_category,
            f"Slide type: {metadata_input.parser_slide_type}",
            f"Confidence: {round(confidence, 2)}",
        ]
        if solution_plan_layer:
            tags.append(f"Solution plan: {solution_plan_layer}")
        if effective_section:
            tags.append(f"Section: {effective_section}")
        if metadata_input.client_name:
            tags.append(f"Client: {metadata_input.client_name}")
        if extra_tags:
            tags.extend(extra_tags)

        review = metadata_input.parser_needs_review if needs_review is None else needs_review
        if review:
            tags.append("Needs review")

        return SlideMetadataClassification(
            slide_type=metadata_input.parser_slide_type,
            solution_plan_layer=solution_plan_layer,
            content_category=content_category,
            section_context=effective_section,
            confidence_score=round(confidence, 2),
            needs_review=review,
            classification_reason=reason,
            tags=self._normalize_tags(tags),
        )

    def _solution_plan_layer(self, haystack: str) -> tuple[str | None, float, str]:
        rules: list[tuple[str, float, str, tuple[str, ...]]] = [
            (
                "Price and Commercial Offer",
                0.94,
                "Mapped to commercial layer.",
                ("commercial offer", "pricing", "price", "fee", "rate card", "usd", "$", "legal plan", "risk mitigation"),
            ),
            (
                "Resource Plan",
                0.9,
                "Mapped to resource planning layer.",
                ("resource plan", "staffing", "on-shore", "off-shore", "near-shore", "contractor", "alliance resource"),
            ),
            (
                "Governance, Roles and Responsibilities",
                0.91,
                "Mapped to governance/roles layer.",
                ("governance", "roles", "responsibilities", "raci", "stakeholder", "steering committee", "org chart"),
            ),
            (
                "Delivery Approach and Schedule",
                0.89,
                "Mapped to delivery schedule layer.",
                ("roadmap", "project plan", "schedule", "timeline", "milestone", "phase", "mobilization", "go-live", "wave", "migration strategy", "cloud migration strategy"),
            ),
            (
                "Methodology and Tools",
                0.9,
                "Mapped to methodology/tools layer.",
                ("methodology", "tools", "pdm", "delivery assets", "delivery products", "proven delivery", "ways of working"),
            ),
            (
                "Solution Components and Scope",
                0.92,
                "Mapped to solution scope layer.",
                ("scope", "in scope", "out of scope", "requirements", "work package", "interfaces", "conversions", "workflows", "forms", "reports", "configuration"),
            ),
            (
                "Effort Estimates and Assumptions",
                0.9,
                "Mapped to effort/assumptions layer.",
                ("effort", "estimate", "assumption", "dependency", "dependencies", "sizing"),
            ),
            (
                "Business & Solution Architectures",
                0.9,
                "Mapped to architecture layer.",
                ("architecture", "application arch", "integration arch", "data model", "security arch", "business process", "solution design"),
            ),
            (
                "Capabilities and Benefits",
                0.86,
                "Mapped to capabilities/benefits layer.",
                ("capability", "capabilities", "benefit", "benefits", "value", "outcomes", "business outcome"),
            ),
            (
                "Vision",
                0.84,
                "Mapped to vision layer.",
                ("vision", "future state", "strategic objective", "north star"),
            ),
        ]
        for layer, confidence, reason, terms in rules:
            if self._contains(haystack, *terms):
                return layer, confidence, reason
        return None, 0.62, "No strong Solution Plan Pyramid signal found."

    def _content_category(self, haystack: str, layer: str | None) -> tuple[str, float, str]:
        if self._contains(haystack, "agenda", "contents", "table of contents"):
            return "Agenda", 0.95, "Detected agenda language."
        if self._contains(haystack, "understanding of the scope", "our understanding", "client context", "business context"):
            return "Client understanding", 0.92, "Detected client-understanding language."
        if layer == "Solution Components and Scope":
            return "Scope / requirements", 0.9, "Detected scope/requirements language."
        if layer == "Business & Solution Architectures":
            return "Solution architecture", 0.88, "Detected architecture language."
        if layer == "Methodology and Tools":
            return "Methodology", 0.88, "Detected methodology/tools language."
        if self._contains(haystack, "migration strategy", "cloud migration strategy"):
            return "Migration strategy", 0.88, "Detected migration strategy language."
        if layer == "Effort Estimates and Assumptions":
            return "Assumptions", 0.88, "Detected assumptions/estimation language."
        if layer == "Delivery Approach and Schedule":
            return "Delivery plan", 0.86, "Detected delivery plan/schedule language."
        if layer == "Governance, Roles and Responsibilities":
            return "Governance", 0.86, "Detected governance/roles language."
        if layer == "Resource Plan":
            return "Resource plan", 0.86, "Detected resource planning language."
        if layer == "Price and Commercial Offer" or self._is_commercial_offer(haystack):
            return "Commercials", 0.92, "Detected pricing/commercial language."
        if self._contains(haystack, "case study", "credential", "qualification", "reference", "experience"):
            return "Credentials", 0.86, "Detected credentials/proof-point language."
        return "Proposal narrative", 0.62, "No strong content-category signal found."

    def _section_matches_layer(self, section_context: str, layer: str | None, category: str) -> bool:
        section = self._normalize(section_context)
        section_layer, _, _ = self._solution_plan_layer(section)
        section_category, _, _ = self._content_category(section, section_layer)
        if section_layer and layer and section_layer == layer:
            return True
        if section_category == category:
            return True
        compatible = {
            frozenset({"Client understanding", "Scope / requirements"}),
            frozenset({"Migration strategy", "Methodology"}),
            frozenset({"Methodology", "Delivery plan"}),
        }
        return frozenset({section_category, category}) in compatible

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

    @staticmethod
    def _first_line(value: str) -> str:
        for line in value.splitlines():
            stripped = line.strip()
            if stripped:
                return stripped
        return ""

    @staticmethod
    def _non_empty_lines(value: str) -> list[str]:
        return [line.strip() for line in value.splitlines() if line.strip()]

    @staticmethod
    def _normalize(value: str) -> str:
        return " ".join(value.lower().replace("’", "'").split())

    @staticmethod
    def _contains(value: str, *terms: str) -> bool:
        return any(term in value for term in terms)

    @staticmethod
    def _is_commercial_offer(value: str) -> bool:
        if "commercial lines" in value:
            value = value.replace("commercial lines", "")
        return any(term in value for term in ("commercial offer", "pricing", "price", "fee", "rate card", "usd", "$"))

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

    @staticmethod
    def _looks_like_title_slide(slide_number: int, word_count: int, normalized: str) -> bool:
        if slide_number != 1:
            return False
        if word_count > 45:
            return False
        title_terms = ("proposal", "response", "rfp", "presentation", "deck", "revised", "prepared for")
        return any(term in normalized for term in title_terms)

    @staticmethod
    def _editability_score_for(category: str) -> str:
        if category in {"Title slide", "Section divider"}:
            return "High"
        if category == "Closing / legal":
            return "Low"
        return "Medium"


def get_ai_provider() -> AiProvider:
    return MockAiProvider()
