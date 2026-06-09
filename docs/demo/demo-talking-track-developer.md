# DECKR — Developer Demo Talking Track

> Audience: Solution Architects, Engineers, Technical Stakeholders
> Last updated: 2026-05-28

---

## 1. File Ingestion Pipeline

- **Upload endpoint** — `POST /api/upload/deck` (sync) or `POST /api/upload/deck/async` (with real-time progress via Server-Sent Events)
- **Chunked streaming** — files uploaded in 1MB chunks, SHA256 checksum computed on the fly for integrity
- **Parsing library** — `python-pptx` — we open the PPTX, iterate `presentation.slides` (1-based), and pull text from every shape with a `has_text_frame` attribute
- **Records created on ingest:**
  - `SourceFile` — raw file metadata (path, size, checksum, processing status)
  - `SourceDeck` — the deck as a logical unit (name inferred from filename, client inferred from first slide/filename)
  - `SlideAsset` — one per slide, linked to its deck. This is the core catalog entity
- **Progress tracking** — thread-safe `ProgressTracker` emits events to the frontend via `sse_starlette.EventSourceResponse`, so users see a live progress bar during upload

**Demo talking point:** "When you upload a PPTX, we don't just store it — we decompose it into individual slide-level assets, each with its own metadata, searchability, and reuse tracking."

---

## 2. Thumbnail Rendering

- **Provider abstraction** — `RenderProvider` ABC with pluggable backends:
  - `LibreOfficeRenderProvider` — headless `soffice --convert-to pdf`, then ImageMagick `convert -density 150` for PDF to PNG
  - `PowerPointLocalRenderProvider` — COM interop via `pywin32` (Windows)
  - `NullRenderProvider` — no-op fallback for CI/test
- **Pipeline:** PPTX → PDF → per-slide PNG at 1600px width
- **Output:** stored as `/files/thumbnails/{deck_id}/slide-{n}.png`, served as static files

**Demo talking point:** "We chose this approach because PPTX rendering is the hardest part — PowerPoint itself is the only thing that renders with 100% fidelity. LibreOffice is 'good enough' for thumbnails, and we can swap in a cloud rendering service later without touching application code."

---

## 3. Metadata & AI Classification

- **Two-layer hybrid approach:**
  - **Layer 1: Deterministic classifier** — keyword/pattern matching, zero external calls
    - Detects slide type (Title, Agenda, Section Opener, Closing, Content)
    - Classifies into 12 taxonomy categories: Solution Architecture, Methodology, Commercials, Credentials, Migration Strategy, Delivery Plan, etc.
    - Assigns confidence scores (0.62–0.96) based on keyword density
  - **Layer 2: AI provider abstraction** — interface contract (`AiProvider`) with methods like `classify_slide()`, `summarize_slide()`, `recommend_slides()`
    - Currently backed by `MockAiProvider` (deterministic, no API calls)
    - Same interface will plug into Claude API or enterprise LLM — zero application code changes needed
- **Solution Plan Pyramid** — 10-layer taxonomy mapping each slide to its role in a proposal:
  1. Vision
  2. Capabilities and Benefits
  3. Business & Solution Architectures
  4. Solution Components and Scope
  5. Effort Estimates and Assumptions
  6. Methodology and Tools
  7. Delivery Approach and Schedule
  8. Governance, Roles and Responsibilities
  9. Resource Plan
  10. Price and Commercial Offer
- **Editability scoring** — High/Medium/Low/Static per slide (Title slides are High, Charts are Static)

**Demo talking point:** "The beauty here is we get useful classification day one with zero AI cost. When we plug in a real LLM, the interface is already defined and tested."

---

## 4. Admin Metadata & Manual Override

- Deck-level metadata: client, industry, domain, platform, proposal archetype, offering
- Slide-level metadata: taxonomy category, slide type, solution plan layer, tags, approval status (Draft → Approved → Restricted → Retired)
- **Inheritance model** — slides inherit deck metadata unless explicitly overridden
- Admin metadata editor in the UI lets users correct/refine AI classifications

**Demo talking point:** "The system classifies automatically, but humans have final say. Admin overrides feed back into the catalog so search stays accurate."

---

## 5. Search & Filtering

- **PostgreSQL Full-Text Search** — not LIKE queries
  - `tsvector` column on `slide_assets` and `source_decks` with **weighted fields**:
    - Weight A (highest): title, deck name, client name
    - Weight B: summary, taxonomy category, industry, domain, platform
    - Weight C: extracted text, archetype, offering
    - Weight D: section context, slide type
  - `plainto_tsquery('english', ?)` for phrase parsing
  - `ts_rank()` for relevance ordering
  - **GIN indexes** for O(log N) lookups even at scale
  - Auto-update triggers — search vectors rebuild on INSERT/UPDATE
- **Autocomplete/suggestions** — dual-pass: prefix match first (`LIKE 'query%'`), then contains fallback, deduplicated by (type, value)
- **Multi-dimensional filtering** — taxonomy, slide type, solution plan layer, archetype, domain, platform, client, industry, approval status, needs-review flag
- **SQLite fallback** — for local dev without Postgres, degrades to LIKE-based search (no ranking)

**Demo talking point:** "We went from basic string matching to ranked full-text search with weighted fields. The difference is night and day — searching 'architecture' now surfaces solution architecture slides above slides that just mention the word once in passing."

---

## 6. Slide Gallery & Browse UX

- **Two browse modes** — Slides view (flat gallery of all slides) vs. Decks view (grouped by source deck)
- **Gallery size** — small (6-col grid), medium (4-col), large (3-col) — persisted to localStorage
- **View modes** — gallery (visual thumbnails) vs. compact (dense list)
- **Infinite scroll** — Intersection Observer triggers next-page fetch, 30 items per page
- **400ms debounced search** — prevents API thrashing on fast typing
- **Filter panel** — collapsible sidebar, multi-select chips, active-filter badge with count, clear-all
- **Slide basket** — multi-select cart for building collections/exports (tracked separately from search state)

**Demo talking point:** "Everything is live data — no mock data anywhere. If the DB is empty, you see empty states. This forces us to keep the real pipeline working at all times."

---

## 7. Collections & PPTX Export (The Hard Problem)

- **Collections** = curated sets of slides from *multiple* source decks, ordered by position
- **The challenge:** combining slides from different PPTX files into one coherent output file

### Why it's hard

- Each slide references a layout → which references a master → which references a theme
- Different decks have different masters, themes, fonts, color schemes
- Internal references use `rId` relationship IDs that must remain consistent
- Media (images, charts, embedded objects) need to be copied without duplication
- A naive copy-paste corrupts the file — PowerPoint won't even open it

### Our approach: Additive Grafting (5-phase algorithm)

1. **Init** — create empty PPTX shell from first source deck (dimensions, docProps)
2. **Resolve dependencies** — for each slide, trace the chain: slide → layout → master → theme
3. **Graft bottom-up** — process theme first, then master, then layout, then slide:
   - **Content-hash deduplication** — identical themes/masters/layouts across decks are consolidated (SHA256)
   - **Globally unique IDs** — counters for master/layout/slide IDs prevent collisions
   - **Relationship preservation** — keep original `rId` values, only retarget the path
   - **Media dedup** — images/charts deduplicated by content hash
4. **Patch master XMLs** — rewrite `<p:sldLayoutIdLst>` with only grafted layouts
5. **Build presentation-level XML** — `<p:sldMasterIdLst>` + `<p:sldIdLst>` in requested order

### Implementation details

- Pure Python `zipfile` module — PPTX files are ZIP archives
- XML manipulation via regex + string ops (faster than full DOM parse for targeted edits)
- `GraftRegistry` dataclass tracks all state: dedup hashes, path mappings, ID counters
- Single-deck fast path: just prune unwanted slides from the ZIP (perfect fidelity)

### Current state & known limitations

- Getting better but not perfect yet. Remaining edge cases:
  - Complex chart references that span multiple parts
  - Embedded OLE objects
  - Cross-slide hyperlinks
  - Some theme inheritance combinations that produce slightly different colors
- Each iteration catches more edge cases, but PPTX is a deeply nested format and PowerPoint is unforgiving about malformed XML

**Demo talking point:** "This is probably the hardest technical problem in the app. PPTX is essentially a ZIP file containing dozens of interconnected XML documents. Merging slides from different decks is like transplanting organs — you need to bring the entire support system (theme, master, layout, media) and make sure nothing rejects."

---

## 8. What's Next (Roadmap)

- **MVP 1B:** Semantic vector search with pgvector — embedding slides for similarity-based retrieval
- **MVP 1C:** RFP intelligence — upload an RFP, auto-generate brief, clarification questions, and a storyboard mapped to our slide catalog
- AI provider swap from Mock → Claude API for real classification and recommendations

**Demo talking point:** "The architecture is already ready for this — the provider contracts are defined, we just need to plug in the real implementations."

---

## Tech Stack Summary

| Layer | Stack |
|-------|-------|
| API | FastAPI, Python 3.11+, SQLAlchemy 2 (async), Pydantic v2 |
| PPTX | python-pptx (parse), zipfile (compose), LibreOffice/ImageMagick (render) |
| Search | PostgreSQL tsvector + GIN indexes, weighted ranked search |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind v3, shadcn/ui |
| Progress | SSE via sse_starlette |
| Storage | Local filesystem (dev), abstracted for S3/cloud swap |
| DB | SQLite (local dev), PostgreSQL (prod) |

---

## Demo Flow Suggestion

1. Start with an upload — show the progress bar, explain what's happening under the hood
2. Show the catalog — point out the metadata that was auto-classified
3. Search for something specific — show ranked results, explain FTS weights
4. Apply filters — show multi-dimensional narrowing
5. Add slides to a collection from different decks — explain the composition challenge
6. Export the collection — open in PowerPoint, show it renders correctly
7. Show admin metadata editor — demonstrate human-in-the-loop override
8. Close with roadmap — vector search, RFP intelligence, LLM classification
