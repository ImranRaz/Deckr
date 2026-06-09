# Architecture Plan: AI-Powered Slide Generation

**Date**: 2026-06-01  
**Status**: Planning  
**Depends on**: Brand template infrastructure (built), knowledge base (MVP 1B), AI provider abstraction (scaffolded)

---

## Context

DECKR now has three conceptual export paths, two of which are implemented:

1. **"Export editable PPTX"** (implemented) — exact fidelity, preserves original slide as-is. The "trusted design" path for proven slides that just need wording changes.

2. **"Export as New"** (implemented) — shape transplant onto brand template. Solves visual consistency when mixing slides from different source decks. Content is preserved but repositioned.

3. **"AI Generate"** (future) — creates brand-new slides from scratch. Content comes from the knowledge base (past slides, documents). Visual execution comes from the brand template's native design vocabulary (layouts, placeholders, charts, icons, colors, fonts).

All three paths coexist permanently. They serve different use cases and none replaces the others.

---

## Why the AI Path is Different

The AI generation path does NOT use shape transplant. It uses the brand template *natively*:

- Picks appropriate layouts from the template's 72+ options
- Fills placeholders using the template's built-in formatting
- Adds tables/charts using the template's style definitions
- Uses the template's color scheme, fonts, and iconography as designed

This is why AI-generated output looks "perfect" — it's not fighting the template, it's using it as intended. The content is contextual (drawn from the library of past proposals, not generic AI output), but the visual execution is native to the brand template.

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend: "Generate Slide Deck" UI                         │
│  - Prompt / guidelines input                                │
│  - Optional RFP upload                                      │
│  - Template auto-selected (active brand template)           │
│  - Slide count target                                       │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Generation Pipeline (services/slide_generation.py)         │
│                                                             │
│  1. Context Assembly                                        │
│     - User prompt + RFP text                                │
│     - Knowledge base search (vector similarity)             │
│     - Pursuit context (if linked)                           │
│                                                             │
│  2. Storyboard Generation (LLM Call #1)                     │
│     - Deck outline: slide titles, intents, content types    │
│     - Maps each slide to a template layout                  │
│                                                             │
│  3. Content Generation (LLM Call #2, per slide)             │
│     - Generates text informed by knowledge base matches     │
│     - Structured output: title, body, bullets, tables       │
│                                                             │
│  4. PPTX Composition                                        │
│     - Opens brand template                                  │
│     - For each slide: pick layout, populate placeholders    │
│     - Native python-pptx placeholder filling                │
│     - Output is indistinguishable from hand-crafted deck    │
└─────────────────────────────────────────────────────────────┘
```

---

## What Exists Today (Ready for AI)

| Component | Status | How It Feeds AI |
|-----------|--------|-----------------|
| `BrandTemplate` model + upload | Built | Template file is the design vocabulary |
| 72 layouts in PwC template | Uploaded | LLM picks from these per-slide |
| `SlideAsset.extracted_text` | Built | Knowledge base content for retrieval |
| `SlideAsset.taxonomy_category` | Built | Helps match relevant past content |
| `KnowledgeAsset` (docs, spreadsheets) | Built | Additional context for generation |
| `AiProvider` abstraction (`services/ai.py`) | Scaffolded | Mock provider → Claude/GPT provider |
| `services/rfp.py` (storyboard, briefs) | Scaffolded | Generation pipeline structure |
| Export infrastructure (storage, download) | Built | Same delivery mechanism |

---

## What Needs to Be Built

### Phase A: Template Design Vocabulary (pre-requisite)

Parse the uploaded brand template into a structured layout catalog:

```python
# Stored as JSON on BrandTemplate or in a separate table
layout_catalog = [
    {
        "index": 1,
        "name": "Title Slide",
        "placeholders": [
            {"type": "title", "idx": 0, "width_emu": ..., "height_emu": ...},
            {"type": "subtitle", "idx": 1, ...}
        ],
        "suitable_for": ["title", "section_divider"]
    },
    {
        "index": 15,
        "name": "Two Column with Image",
        "placeholders": [
            {"type": "title", "idx": 0},
            {"type": "body", "idx": 1},
            {"type": "picture", "idx": 2}
        ],
        "suitable_for": ["narrative_with_visual", "case_study"]
    },
    ...
]
```

This catalog is what the LLM uses to select layouts. It's extracted once on template upload and stored.

### Phase B: Vector Embeddings for Knowledge Base (MVP 1B)

- Add pgvector extension
- Embed `SlideAsset.extracted_text` and `KnowledgeAsset.extracted_text`
- Semantic search: "find past slides about Guidewire cloud migration assumptions"
- This replaces keyword matching with true semantic retrieval

### Phase C: LLM Integration (Claude API)

Add real provider to `services/ai.py`:

```python
class ClaudeAiProvider(AiProvider):
    def generate_deck_storyboard(self, prompt, context, slide_count) -> list[dict]:
        """LLM plans the deck structure."""

    def generate_slide_content(self, slot, reference_text, layout_info) -> dict:
        """LLM generates content for one slide, informed by:
        - The storyboard slot (what this slide should communicate)
        - Reference text from similar past slides (knowledge base)
        - Layout constraints (what placeholders are available)
        """
```

### Phase D: Native Composition

Unlike shape transplant, AI-generated slides use `python-pptx` high-level API:

```python
from pptx import Presentation
from pptx.util import Inches, Pt

prs = Presentation(template_path)
layout = prs.slide_layouts[selected_layout_index]
slide = prs.slides.add_slide(layout)

# Fill placeholders natively — template formatting is preserved
slide.placeholders[0].text = generated_title
slide.placeholders[1].text_frame.text = generated_body
```

This works because `.potx` templates define exactly how placeholders should look. The AI just needs to put the right words in the right spots.

---

## Content Strategy: Knowledge Base vs Generic AI

The key differentiator from tools like "Think Space" is that our AI draws from the organization's actual past work:

- **Generic AI**: "Write a slide about cloud migration assumptions" → produces plausible but generic consulting content
- **DECKR AI**: "Write a slide about cloud migration assumptions" → searches the knowledge base, finds 8 past slides about GW cloud migration assumptions from Hartford, HIG, Aviva proposals → generates content that reflects actual delivery experience, real estimation patterns, proven messaging

This is why the upload/catalog/metadata pipeline we've built is the foundation. Every slide uploaded and tagged feeds the AI's context window.

---

## MVP Requirements (Updated 2026-06-09)

The following are REQUIRED for the AI generation MVP — without them the output is generic and unimpressive:

### 1. Vector Semantic Search (REQUIRED)

Keyword matching is not enough. "Cloud migration governance" must find slides about "steering committee structure for GWCP transitions" even without exact keyword overlap.

- PostgreSQL + pgvector extension (already in migration 001)
- Embed `extracted_text` for all SlideAssets and KnowledgeAssets
- Retrieval at generation time: find 5 most semantically similar past slides per storyboard slot
- Embedding model: Voyage AI or similar (Anthropic partnership)

### 2. Charts & Diagrams (REQUIRED)

Plain text slides won't demonstrate value. Output must include:

- **Native charts** via python-pptx (bar, column, line, pie, doughnut) — LLM generates structured chart data
- **Diagram-style layouts** using positioned shapes with connectors (process flows, layered architectures, pyramids)
- Tables with proper formatting

### 3. Icons & Image Library (REQUIRED)

User will upload PwC icon packs (PNG/SVG). System catalogs them with semantic tags:

- New `IconAsset` model: name, tags, file_path, category
- LLM specifies which icons to place and where
- System matches by tag similarity, places at specified position
- Icons come from PwC brand template resources (already downloaded)

### 4. Claude API Integration

- Using Anthropic Claude API (user's available LLM access)
- Need standalone API key from console.anthropic.com
- Claude Sonnet for speed (~$0.16/deck), Opus for quality (~$0.80/deck)

---

## Revised Implementation Order

```
Phase 1:  Claude API Provider                     [1 day]
Phase 2:  Vector Embeddings + Semantic Search     [2 days]
Phase 3:  Knowledge Retrieval (vector-powered)    [0.5 day]
Phase 4:  Slide Generation Pipeline               [2 days]
Phase 5:  Charts, Diagrams, Icons                 [3 days]
Phase 6:  API Endpoint                            [0.5 day]
Phase 7:  Frontend UI                             [1 day]
```

**Total: ~10 days for polished MVP**

---

## What Makes This NOT Generic

| Generic AI | DECKR AI |
|------------|----------|
| "Here are 5 phases for cloud migration" | "Based on 8 past PwC Guidewire proposals, here's the proven 4-phase approach" |
| Generic bullet points | Content drawn from approved, client-tested proposal language |
| No visuals | Charts with real estimation patterns, PwC-branded icons |
| Random layout | Uses exact PwC template layouts as designed |
| No context | Knows the solution plan pyramid, proposal archetype, platform specifics |

---

## What User Needs to Provide

1. **Anthropic API key** (from console.anthropic.com)
2. **PwC icon pack** (PNG/SVG files with descriptive filenames)
3. **PostgreSQL** (needed for pgvector — local Docker or switch from SQLite)

---

## Open Decisions

1. **Embedding model**: Voyage AI vs Cohere vs OpenAI embeddings (need to confirm access)
2. **Human-in-the-loop**: Generate storyboard first for review, then content? Or fully automatic?
3. **Iterative refinement**: "Regenerate slide 3 with more detail" — per-slide regeneration (post-MVP)
