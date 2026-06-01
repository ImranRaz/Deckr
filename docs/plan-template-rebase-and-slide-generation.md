# Implementation Plan: Template-Based Export & Slide Generation

**Date**: 2026-06-01  
**Status**: Draft  
**Depends on**: Existing composition engine (`services/composition.py`), RFP service (`services/rfp.py`), AI provider (`services/ai.py`)

---

## Context

### Problem 1: Multi-Deck Export Visual Corruption

Current multi-deck export (`_merge_multi_deck`) preserves each slide's full dependency chain (slide → layout → master → theme). When slides originate from different decks with different masters, the output PPTX contains multiple masters with conflicting theme colors, fonts, and styles. PowerPoint renders each slide using its own master's palette — producing inconsistent look/feel.

### Problem 2: RFP-to-Slide Generation

Roadmap item (MVP 1C): upload an RFP and have the system generate a branded slide deck, informed by the entire knowledge base of prior slides and documents. This mirrors the "PwC Think Space" application's workflow: prompt + template → LLM → PPTX download.

### Reference: PwC Think Space Architecture (Reverse-Engineered)

- **Frontend**: Angular (Vite build)
- **API**: `POST /api/v1/ddc/slide-creation` (multipart/form-data)
  - Fields: `template_name`, `template_id`, `additional_guidelines`
- **Response**: `{ "status": "success", "download_url": "<cloudfront-url>.pptx" }`
- **Backend**: ~39s processing (LLM generation + python-pptx assembly + S3 upload)
- **Storage**: S3 via CloudFront CDN
- **Output**: ~1.3MB branded .pptx file

---

## Phase 1: Brand Template Upload & Management

### Goal
Allow users to upload a standard PwC brand template PPTX that serves as the canonical shell for all multi-deck exports and generated decks.

### Data Model

```python
# New model in models/domain.py
class BrandTemplate(Base):
    __tablename__ = "brand_templates"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_string)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    layout_count: Mapped[int] = mapped_column(Integer, default=0)
    layout_manifest: Mapped[list] = mapped_column(JSON, default=list)
    # layout_manifest stores: [{"index": 0, "name": "Title Slide", "placeholder_count": 2, "placeholder_types": ["title", "subtitle"]}, ...]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
```

### API Endpoints

```
POST   /api/templates/upload        — Upload a .pptx brand template
GET    /api/templates               — List all brand templates
GET    /api/templates/{id}          — Get template details + layout manifest
PATCH  /api/templates/{id}          — Update name/description/default flag
DELETE /api/templates/{id}          — Remove template
```

### Upload Processing

On upload, extract and persist:
1. Store the .pptx file (same storage abstraction as decks)
2. Parse all slide layouts from the template using `python-pptx`:
   - Layout name
   - Placeholder count, types (title, body, picture, table, chart, etc.)
   - Placeholder positions/dimensions
3. Store this as `layout_manifest` JSON for fast matching later

### Files to Create/Modify

| File | Action |
|------|--------|
| `models/domain.py` | Add `BrandTemplate` model |
| `schemas/domain.py` | Add `BrandTemplateResponse`, `BrandTemplateUpload` schemas |
| `api/routes/templates.py` | New route module |
| `api/router.py` | Register `/templates` routes |
| `services/template_management.py` | Upload processing, layout extraction |
| `db/session.py` | Add `BrandTemplate` to `create_all` |

---

## Phase 2: Template-Rebased Multi-Deck Export

### Goal
New export mode where slides from multiple source decks are assembled onto a single brand template, producing a visually consistent output regardless of source diversity.

### Core Algorithm: Content Transplant

Instead of grafting the full dependency chain (theme → master → layout → slide), we:

1. Open the brand template as the output shell (it already has master/layouts/theme)
2. For each source slide:
   a. Determine the best-matching layout in the brand template
   b. Create a new blank slide from that layout
   c. **Transplant all shapes** from the source slide onto the new slide
   d. Copy all dependent media (images, charts, embedded objects)

### Layout Matching Strategy

Score each brand template layout against the source slide:

```
Priority 1: Exact layout name match (case-insensitive)
Priority 2: Placeholder type signature match
  - Count placeholders by type (title, body, picture, etc.)
  - Score = matching types / max(source types, target types)
Priority 3: Placeholder count proximity
Priority 4: Fallback to "Blank" layout (safest — no conflicting placeholders)
```

For most real-world slides, "Blank" layout will be the safest default because:
- Source slides often have custom-positioned shapes that don't align with template placeholders
- Content is transplanted as free-form shapes regardless of layout

### Shape Transplant: What Gets Copied

| Shape Type | Copy Strategy | Theme Color Behavior |
|------------|---------------|---------------------|
| **Text boxes** (`<p:sp>` with `<p:txBody>`) | Copy full shape XML. Text formatting (font, size, bold) is inline. | `schemeClr` references automatically remap to new template's theme palette — **this is the win** |
| **Images** (`<p:pic>`) | Copy shape XML + copy image blob to `ppt/media/`. Update `rId` reference in slide rels. | N/A — images are bitmap |
| **Tables** (`<a:graphicFrame>` with `<a:tbl>`) | Copy full graphic frame XML. Table cell styling is embedded. | `schemeClr` in cell fills/borders remaps to new theme |
| **Charts** (`<c:chart>`) | Copy chart XML part + embedded xlsx + shape reference. Charts are self-contained packages. | Chart colors referencing `schemeClr` remap |
| **SmartArt / Diagrams** | Copy all diagram parts (data.xml, colors.xml, style.xml, drawing.xml) + shape reference | Diagram colors remap |
| **Grouped shapes** (`<p:grpSp>`) | Copy entire group XML recursively. Media within groups handled per-element. | Each child shape's colors remap individually |
| **OLE / Embedded objects** | Copy blob + shape XML as-is | N/A |
| **Connectors** (`<p:cxnSp>`) | Copy shape XML directly | Line colors remap |
| **Freeform / Custom geometry** | Copy shape XML directly | Fill/line colors remap |

### Handling Placeholders vs. Free Shapes

Source slides may contain:
- **Placeholder shapes** (inherited from their original layout) — these have `<p:ph>` elements
- **Free shapes** (manually placed) — no `<p:ph>` element

Strategy:
- **Strip `<p:ph>` elements** from all transplanted shapes. This converts placeholder shapes into free-standing shapes at their original position/size.
- This avoids conflicts with the target layout's own placeholders.
- Position and size (`<a:xfrm>`) are preserved exactly.

### Font Handling

Potential issue: source slides may reference fonts not declared in the target template's theme.

Strategy:
- After transplanting all slides, scan all text runs for `<a:latin typeface="...">` and `<a:ea typeface="...">` declarations
- If a font is explicitly declared on the run (not using theme font like `+mj-lt`), it will render correctly as long as the font is installed on the viewing machine
- Fonts using theme references (`+mj-lt`, `+mn-lt`) will automatically use the brand template's declared fonts — **this is desirable**
- No action needed unless we want to forcibly remap all fonts to the template's font family (future enhancement)

### Slide Dimensions

- Use the brand template's slide dimensions (`<p:sldSz>`) as the output dimensions
- If source slides have different dimensions, shapes may need scaling (Phase 2B enhancement)
- For MVP: assume all PwC decks are 16:9 widescreen (13333400 x 7500000 EMUs / 10" x 5.625")
- Log a warning if dimension mismatch is detected

### API Changes

Modify the export endpoint to accept an optional `template_id`:

```python
class ExportRequest(BaseModel):
    asset_ids: list[str] = []
    collection_id: str | None = None
    file_name: str = "export.pptx"
    template_id: str | None = None  # NEW: if set, rebase onto this brand template
```

When `template_id` is provided and multiple source decks are involved:
- Use template-rebased export instead of additive graft
- Single-deck exports can optionally use template rebase too (user choice)

### Implementation: New Method in composition.py

```python
def _rebase_onto_template(
    self, assets: list[SlideAsset], target_path: Path, template_path: Path
) -> None:
    """Assemble slides from multiple sources onto a single brand template."""
    # 1. Copy template as the output shell
    # 2. Parse template's layout manifest
    # 3. For each asset:
    #    a. Open source deck
    #    b. Match source slide to best template layout
    #    c. Add new slide from that layout
    #    d. Copy all shapes from source slide
    #    e. Copy all media dependencies
    # 4. Remove template's placeholder slides (slide 1, etc.)
    # 5. Write final PPTX
```

### Files to Create/Modify

| File | Action |
|------|--------|
| `services/composition.py` | Add `_rebase_onto_template()` method, modify `export_assets()` to route |
| `services/template_rebase.py` | New module: layout matching, shape transplant, media copy logic |
| `schemas/domain.py` | Add `template_id` to `ExportRequest` |
| `api/routes/export.py` | Pass template_id through to composer |

### Known Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Shapes overflow target slide dimensions | Log warning; future: scale shapes proportionally |
| Charts with external data links break | Copy embedded xlsx; external links preserved as-is |
| SmartArt loses custom colors | SmartArt colors are in diagram/colors.xml — copy verbatim |
| Animated slides lose animations | Animations reference shape IDs — preserved since we copy shape XML |
| Source slide has notes | Copy notesSlide part if present |

---

## Phase 3: Slide Generation from RFP (Think Space Equivalent)

### Goal
Upload an RFP → system generates a branded slide deck using:
1. LLM intelligence to plan content
2. Knowledge base (existing slides, documents) for reusable content
3. Brand template for visual consistency

### Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Frontend   │────▶│  /api/v1/generate │────▶│  Generation     │
│  (prompt +  │     │  /slide-deck      │     │  Pipeline       │
│  template)  │     └──────────────────┘     └────────┬────────┘
└─────────────┘                                       │
                                                      ▼
                                    ┌─────────────────────────────┐
                                    │  1. Parse RFP / prompt       │
                                    │  2. Generate storyboard      │
                                    │  3. Search knowledge base    │
                                    │  4. Generate slide content   │
                                    │  5. Compose onto template    │
                                    │  6. Return download URL      │
                                    └─────────────────────────────┘
```

### API Endpoint

```
POST /api/v1/generate/slide-deck
Content-Type: multipart/form-data

Fields:
  - template_id: str (required — brand template to use)
  - prompt: str (required — what the deck should be about)
  - rfp_file: UploadFile (optional — full RFP document)
  - pursuit_id: str (optional — link to existing pursuit for context)
  - target_slide_count: int (optional, default: 8)
  - include_knowledge_base: bool (optional, default: true)

Response:
{
  "status": "success",
  "download_url": "/api/files/exports/<uuid>.pptx",
  "storyboard": [...],
  "slides_generated": 8,
  "knowledge_sources_used": ["deck-name-1", "deck-name-2"]
}
```

### Generation Pipeline (services/slide_generation.py)

#### Step 1: Context Assembly
```python
def _assemble_context(self, prompt, rfp_text, pursuit) -> GenerationContext:
    """Combine all available context for the LLM."""
    # - User's prompt / additional guidelines
    # - RFP text (if uploaded)
    # - Pursuit brief (if linked)
    # - Knowledge base summary (slide texts, document summaries)
```

#### Step 2: Storyboard Generation (LLM Call #1)
```python
def _generate_storyboard(self, context: GenerationContext, slide_count: int) -> list[StoryboardSlot]:
    """LLM generates the deck outline."""
    # Input: context + target slide count
    # Output: ordered list of:
    #   - title
    #   - intent (what this slide should communicate)
    #   - content_type (title, narrative, architecture, timeline, etc.)
    #   - suggested_layout (maps to template layout names)
    #   - key_points: list[str]
```

#### Step 3: Knowledge Base Search
```python
def _find_relevant_content(self, storyboard: list[StoryboardSlot]) -> dict[int, list[SlideAsset]]:
    """For each storyboard slot, find reusable slides/content from the catalog."""
    # MVP: keyword match against slide extracted_text and metadata
    # Future (MVP 1B): vector similarity search via pgvector
    # Returns: slot_index → list of relevant existing slides (ranked)
```

#### Step 4: Slide Content Generation (LLM Call #2)
```python
def _generate_slide_content(
    self, slot: StoryboardSlot, relevant_assets: list[SlideAsset]
) -> SlideContent:
    """LLM generates actual content for one slide."""
    # Input:
    #   - Storyboard slot (title, intent, key points)
    #   - Relevant existing slide text (as reference/inspiration)
    # Output:
    #   - title: str
    #   - subtitle: str | None
    #   - body_text: str (bullet points, paragraphs)
    #   - speaker_notes: str
    #   - content_type: str (for layout selection)
    #   - table_data: list[list[str]] | None (if table slide)
    #   - diagram_description: str | None (future: SmartArt generation)
```

#### Step 5: PPTX Composition
```python
def _compose_deck(
    self, template_path: Path, slides: list[SlideContent]
) -> Path:
    """Write generated content onto the brand template using python-pptx."""
    from pptx import Presentation
    from pptx.util import Inches, Pt, Emu
    
    prs = Presentation(template_path)
    
    # Remove template's default slides
    # For each generated slide:
    #   1. Pick the best layout from the template
    #   2. Add a slide from that layout
    #   3. Populate placeholders with generated content
    #   4. Add tables if table_data is present
    #   5. Set speaker notes
    
    output_path = settings.export_root / f"{uuid4()}.pptx"
    prs.save(output_path)
    return output_path
```

### Layout Selection for Generated Slides

Map `content_type` from LLM output to template layouts:

```python
CONTENT_TYPE_TO_LAYOUT = {
    "title": "Title Slide",
    "section_divider": "Section Header",
    "narrative": "Title and Content",
    "two_column": "Two Content",
    "comparison": "Comparison",
    "picture": "Title and Picture",
    "blank": "Blank",
    "table": "Title and Content",  # table placed as shape
    "architecture": "Blank",       # diagram placed as shape
}
```

### AI Provider Changes

Add new methods to `AiProvider` base class:

```python
class AiProvider:
    # ... existing methods ...

    def generate_deck_storyboard(
        self, prompt: str, rfp_text: str | None, knowledge_context: str, slide_count: int
    ) -> list[dict]:
        """Generate a structured deck storyboard from prompt + context."""
        raise NotImplementedError

    def generate_slide_content(
        self, slot: dict, reference_text: str
    ) -> dict:
        """Generate content for a single slide given its storyboard slot and reference material."""
        raise NotImplementedError
```

### LLM Integration (Real Provider)

```python
class ClaudeAiProvider(AiProvider):
    """Production provider using Claude API."""

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = "claude-sonnet-4-6-20250514"

    def generate_deck_storyboard(self, prompt, rfp_text, knowledge_context, slide_count):
        system_prompt = """You are a proposal specialist at a consulting firm.
        Generate a slide deck storyboard that is structured, compelling, and
        appropriate for a client-facing proposal presentation..."""

        # Use structured output to get JSON storyboard
        ...

    def generate_slide_content(self, slot, reference_text):
        system_prompt = """Generate professional slide content for a consulting
        proposal. Use clear, concise language. Structure bullets hierarchically.
        Reference the provided knowledge base content where relevant..."""

        # Use structured output for slide content
        ...
```

### Files to Create/Modify

| File | Action |
|------|--------|
| `services/slide_generation.py` | **New**: full generation pipeline |
| `services/ai.py` | Add `generate_deck_storyboard()` and `generate_slide_content()` methods + Claude implementation |
| `api/routes/generate.py` | **New**: generation endpoint |
| `api/router.py` | Register `/generate` routes |
| `schemas/domain.py` | Add generation request/response schemas |
| `core/config.py` | Add `ANTHROPIC_API_KEY`, `AI_PROVIDER` enum expansion |

### Async Considerations

Generation takes 30-60 seconds (similar to Think Space's 39s). Two approaches:

**Option A: Synchronous (simpler, Think Space's approach)**
- Client POSTs, waits for response (with timeout)
- Frontend shows a loading spinner
- Works for MVP

**Option B: Async with polling (better UX)**
- POST returns a `job_id` immediately
- Client polls `GET /api/v1/generate/status/{job_id}`
- When complete, response includes `download_url`
- Better for production (avoids HTTP timeouts)

**Recommendation**: Start with Option A for MVP, refactor to B when needed.

---

## Phase 4: Frontend Integration

### Template Management UI
- Settings/Admin page: upload and manage brand templates
- Template picker component (reusable across export and generation flows)

### Enhanced Export Flow
- When exporting a collection with slides from multiple decks:
  - Show a prompt: "These slides come from X different templates. Rebase onto a brand template?"
  - Template picker → export

### Generation UI (Think Space equivalent)
- New page or modal: `/generate` or accessible from pursuit page
- Form:
  - Text area for prompt/guidelines
  - Optional RFP file upload
  - Template picker
  - Slide count selector
  - "Generate Deck" button
- Loading state (30-60s)
- Result: download link + storyboard preview

---

## Implementation Order

```
Phase 1: Brand Template Upload          (2-3 days)
  └── Unblocks Phase 2 and Phase 3

Phase 2: Template-Rebased Export         (4-5 days)
  ├── Layout matching logic
  ├── Shape transplant engine
  ├── Media dependency copy
  ├── Integration tests with real PwC templates
  └── Frontend template picker in export flow

Phase 3: Slide Generation Pipeline       (5-7 days)
  ├── Claude AI provider (real LLM calls)
  ├── Knowledge base search (keyword MVP)
  ├── Storyboard generation
  ├── Slide content generation
  ├── Composition onto template (uses python-pptx directly)
  └── API endpoint + frontend UI

Phase 4: Frontend Integration            (3-4 days)
  ├── Template management page
  ├── Export flow enhancement
  └── Generation page/modal
```

**Total estimate: ~2-3 weeks**

---

## Open Questions

1. **Slide dimensions**: Should we support both 16:9 and 4:3 templates, or assume all PwC templates are 16:9 widescreen?

2. **Layout matching granularity**: For Phase 2, should we always use "Blank" layout (safest) or attempt smart matching? Smart matching risks placeholder conflicts but produces better theme integration.

3. **Font remapping**: Should we forcibly remap all font references to the template's declared fonts, or only let theme-referenced fonts (`+mj-lt`) remap naturally?

4. **Knowledge base search**: For Phase 3 MVP, is keyword/metadata matching sufficient, or do we need vector search (pgvector) from day one?

5. **Generation model**: Claude Sonnet for speed (~15s) or Claude Opus for quality (~40s)? Or make it configurable?

6. **Image generation**: Should generated slides include AI-generated diagrams/images, or text-only for MVP?

7. **Existing graft export**: Should we keep the current additive-graft export as an option (for users who want original fidelity), or replace it entirely with template rebase?

---

## Technical Assumptions

- All PwC brand templates follow standard OOXML structure with named layouts
- `python-pptx` is already a project dependency and sufficient for reading/writing
- The low-level ZIP/XML manipulation in `composition.py` can be extended for the rebase logic (some operations are easier with python-pptx's high-level API, some require raw XML access)
- Claude API access will be available via `ANTHROPIC_API_KEY` environment variable
- Export storage continues to use local filesystem (same `settings.export_root`)
