# DECKR — Architecture Diagrams

> Last updated: 2026-05-28

---

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (Next.js 15)                           │
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  Upload UI   │  │   Catalog    │  │ Collections  │  │    Admin     │   │
│  │  + Progress  │  │   Gallery    │  │  + Basket    │  │   Metadata   │   │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘   │
│         │                  │                  │                  │           │
│         │    lib/api.ts — Typed API Client (fetch + mediaUrl)   │           │
└─────────┼──────────────────┼──────────────────┼──────────────────┼───────────┘
          │                  │                  │                  │
          ▼                  ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            API GATEWAY (FastAPI)                             │
│                          http://127.0.0.1:8000                              │
│                                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │  /upload  │  │  /assets │  │/collections│ │  /export │  │  /search │    │
│  │  /deck   │  │  /catalogs│  │           │  │  /pptx   │  │ /suggest │    │
│  └────┬─────┘  └────┬─────┘  └─────┬─────┘  └────┬─────┘  └────┬─────┘    │
│       │              │              │              │              │          │
│  ┌────┴──────────────┴──────────────┴──────────────┴──────────────┴────┐    │
│  │                        SERVICE LAYER                                 │    │
│  │                                                                      │    │
│  │  ┌─────────────┐  ┌──────────┐  ┌─────────────┐  ┌─────────────┐  │    │
│  │  │   Slide     │  │ Metadata │  │   Catalog   │  │ Composition │  │    │
│  │  │ Extraction  │  │ + AI     │  │   Service   │  │   Engine    │  │    │
│  │  └─────────────┘  └──────────┘  └─────────────┘  └─────────────┘  │    │
│  │  ┌─────────────┐  ┌──────────┐  ┌─────────────┐                    │    │
│  │  │  Thumbnail  │  │ Storage  │  │     RFP     │                    │    │
│  │  │  Rendering  │  │ Service  │  │ Intelligence│                    │    │
│  │  └─────────────┘  └──────────┘  └─────────────┘                    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     DATA LAYER (SQLAlchemy 2)                        │    │
│  │                                                                      │    │
│  │   SQLite (local dev)  ←──or──→  PostgreSQL (prod, FTS, pgvector)    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            FILE SYSTEM / STORAGE                             │
│                                                                             │
│   /storage/decks/{uuid}.pptx          Original uploaded files               │
│   /storage/thumbnails/{deck_id}/      Rendered PNG previews                 │
│   /storage/exports/{uuid}.pptx        Generated export files                │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## PPTX Ingestion Pipeline

```
┌──────────┐
│  User    │
│  Browser │
└────┬─────┘
     │
     │  POST /api/upload/deck/async
     │  (multipart/form-data)
     ▼
┌─────────────────────────────────────────────────────────┐
│  1. UPLOAD & STORE                                       │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Chunked streaming (1MB chunks)                  │    │
│  │  SHA256 checksum computed on-the-fly             │    │
│  │  File saved → /storage/decks/{uuid}.pptx        │    │
│  │  Creates: SourceFile record                      │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  ──── SSE Progress: "uploading" ────────────────────►   │
└───────────────────────────┬─────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  2. SLIDE EXTRACTION (python-pptx)                       │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Open PPTX as Presentation object                │    │
│  │  Iterate presentation.slides (1-based index)     │    │
│  │  For each slide:                                  │    │
│  │    → Extract text from all shapes.has_text_frame │    │
│  │    → Flatten paragraphs into single text blob    │    │
│  │    → Create ExtractedSlide(number, text)         │    │
│  │  Creates: SourceDeck record                      │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  ──── SSE Progress: "extracting slides" ────────────►   │
└───────────────────────────┬─────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  3. METADATA CLASSIFICATION                              │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Deterministic Classifier (Layer 1):             │    │
│  │    → Slide type detection (Title/Agenda/Content) │    │
│  │    → Taxonomy (12 categories via keywords)       │    │
│  │    → Solution Plan layer (10-tier pyramid)       │    │
│  │    → Confidence scoring (0.62–0.96)              │    │
│  │    → Editability scoring (High/Med/Low/Static)   │    │
│  │                                                   │    │
│  │  AI Provider (Layer 2 — future):                 │    │
│  │    → classify_slide() / summarize_slide()        │    │
│  │    → Currently: MockAiProvider (deterministic)   │    │
│  │    → Future: Claude API / Enterprise LLM         │    │
│  │                                                   │    │
│  │  Creates: SlideAsset records (one per slide)     │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  ──── SSE Progress: "classifying" ──────────────────►   │
└───────────────────────────┬─────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  4. THUMBNAIL RENDERING                                  │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  RenderProvider (abstraction):                    │    │
│  │                                                   │    │
│  │  PPTX ──→ PDF ──→ PNG (per slide)               │    │
│  │       │         │                                 │    │
│  │       │         └─ ImageMagick convert            │    │
│  │       │            -density 150 -quality 85       │    │
│  │       │            Output: 1600px wide PNGs       │    │
│  │       │                                           │    │
│  │       └─ LibreOffice (headless)                   │    │
│  │          soffice --convert-to pdf                  │    │
│  │          OR                                       │    │
│  │          PowerPoint COM (pywin32, Windows)        │    │
│  │                                                   │    │
│  │  Output: /thumbnails/{deck_id}/slide-{n}.png     │    │
│  │  Updates: SlideAsset.thumbnail_path              │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  ──── SSE Progress: "rendering thumbnails" ─────────►   │
└───────────────────────────┬─────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  5. SEARCH INDEX UPDATE                                  │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  PostgreSQL triggers auto-rebuild tsvector:      │    │
│  │                                                   │    │
│  │  slide_assets.search_vector =                    │    │
│  │    setweight(to_tsvector(title), 'A')      ||    │    │
│  │    setweight(to_tsvector(summary), 'B')    ||    │    │
│  │    setweight(to_tsvector(category), 'B')   ||    │    │
│  │    setweight(to_tsvector(text), 'C')       ||    │    │
│  │    setweight(to_tsvector(context), 'D')          │    │
│  │                                                   │    │
│  │  GIN index updated automatically                 │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  ──── SSE Progress: "complete" ─────────────────────►   │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
                    ┌───────────────┐
                    │  Slide ready  │
                    │  in catalog   │
                    └───────────────┘
```

---

## Data Model (Entity Relationships)

```
┌───────────────┐
│  SourceFile   │
│───────────────│
│  id (PK)      │
│  original_name│
│  content_type │
│  storage_path │
│  size_bytes   │
│  checksum     │
│  status       │
└───────┬───────┘
        │ 1:N
        ▼
┌───────────────────┐
│    SourceDeck     │
│───────────────────│
│  id (PK)          │
│  source_file_id   │──────────────────────────────────┐
│  name             │                                   │
│  client_name      │        Deck-level metadata        │
│  slide_count      │     (inherited by slides)         │
│  industry         │                                   │
│  domain           │                                   │
│  platform         │                                   │
│  archetype        │                                   │
│  offering         │                                   │
│  search_vector    │                                   │
└───────┬───────────┘                                   │
        │ 1:N                                           │
        ▼                                               │
┌───────────────────────┐                               │
│      SlideAsset       │◄── inherits metadata ─────────┘
│───────────────────────│
│  id (PK)              │
│  source_deck_id (FK)  │
│  slide_number         │
│  title                │
│  summary              │
│  extracted_text       │
│  thumbnail_path       │
│  taxonomy_category    │
│  slide_type           │
│  solution_plan_layer  │
│  confidence_score     │
│  editability_score    │
│  approval_status      │
│  needs_review         │
│  reuse_count          │
│  tags                 │
│  search_vector        │
└───────────┬───────────┘
            │
            │ N:M (via CollectionItem)
            ▼
┌───────────────────────┐         ┌───────────────────┐
│   CollectionItem      │         │    Collection     │
│───────────────────────│         │───────────────────│
│  id (PK)              │         │  id (PK)          │
│  collection_id (FK) ──┼────────►│  name             │
│  slide_asset_id (FK)  │         │  description      │
│  position             │         │  pursuit_id (FK)  │
│  fit_score            │         │  preview_asset_id │
│  notes                │         └─────────┬─────────┘
└───────────────────────┘                   │
   UNIQUE(collection_id, slide_asset_id)    │ N:1
                                            ▼
                                 ┌───────────────────┐
                                 │     Pursuit       │
                                 │───────────────────│
                                 │  id (PK)          │
                                 │  name             │
                                 │  client_name      │
                                 │  rfp_text         │
                                 │  brief            │
                                 └───────────────────┘
```

---

## Collection Export / PPTX Composition

```
┌──────────────────────────────────────────────────────────────────────────┐
│  INPUT: Collection with slides from multiple source decks                 │
│                                                                           │
│  Slide A (Deck 1)  ──┐                                                   │
│  Slide B (Deck 2)  ──┼──►  POST /api/export/pptx                        │
│  Slide C (Deck 1)  ──┤     { collection_id: "..." }                      │
│  Slide D (Deck 3)  ──┘                                                   │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │
                                    ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  SINGLE-DECK FAST PATH (if all slides from same deck)                     │
│                                                                           │
│  Open source PPTX as ZIP → prune unwanted slides → write output           │
│  Result: Perfect fidelity (no modification to slide content)              │
└──────────────────────────────────────────────────────────────────────────┘

                          ── OR (multi-deck) ──

┌──────────────────────────────────────────────────────────────────────────┐
│  MULTI-DECK: ADDITIVE GRAFTING ALGORITHM                                  │
│                                                                           │
│  Phase 1: INIT SHELL                                                      │
│  ┌────────────────────────────────────────────────────────┐              │
│  │  Create empty PPTX from first source deck               │              │
│  │  Copy: _rels/.rels, docProps/, slide dimensions          │              │
│  │  Initialize: Content_Types.xml                           │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                           │
│  Phase 2: RESOLVE DEPENDENCIES (per slide)                                │
│  ┌────────────────────────────────────────────────────────┐              │
│  │  slide.xml → slideLayout.xml → slideMaster.xml → theme.xml            │
│  │                                                         │              │
│  │  Each slide carries its full dependency chain            │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                           │
│  Phase 3: GRAFT BOTTOM-UP                                                 │
│  ┌────────────────────────────────────────────────────────┐              │
│  │                                                         │              │
│  │  theme.xml ──► slideMaster.xml ──► slideLayout.xml ──► slide.xml      │
│  │     │              │                    │                │              │
│  │     ▼              ▼                    ▼                ▼              │
│  │  Dedup by       Dedup by            Dedup by         Always            │
│  │  SHA256         content+theme       content+master   unique            │
│  │  hash           hash                hash                               │
│  │                                                         │              │
│  │  ┌─────────────────────────────────────┐               │              │
│  │  │  GraftRegistry tracks:              │               │              │
│  │  │  • themes_by_hash                   │               │              │
│  │  │  • masters_by_hash                  │               │              │
│  │  │  • layouts_by_hash                  │               │              │
│  │  │  • media_by_hash                    │               │              │
│  │  │  • Globally unique ID counters      │               │              │
│  │  │  • Relationship ID (rId) mappings   │               │              │
│  │  └─────────────────────────────────────┘               │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                           │
│  Phase 4: PATCH MASTERS                                                   │
│  ┌────────────────────────────────────────────────────────┐              │
│  │  Rewrite <p:sldLayoutIdLst> with only grafted layouts   │              │
│  │  Write master .rels files with retargeted references    │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                           │
│  Phase 5: BUILD PRESENTATION                                              │
│  ┌────────────────────────────────────────────────────────┐              │
│  │  presentation.xml:                                      │              │
│  │    <p:sldMasterIdLst> — all grafted masters             │              │
│  │    <p:sldIdLst> — all slides in requested order         │              │
│  │  presentation.xml.rels — all relationships              │              │
│  │  [Content_Types].xml — all content type overrides       │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                           │
└───────────────────────────────────┬──────────────────────────────────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  Output: merged.pptx │
                         │  (FileResponse)      │
                         └─────────────────────┘
```

---

## Search Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  USER QUERY: "cloud migration methodology"                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
     ┌──────────────┐ ┌─────────┐ ┌────────────┐
     │ Autocomplete │ │  Search │ │  Filters   │
     │  /suggest    │ │ /assets │ │  (applied) │
     └──────┬───────┘ └────┬────┘ └─────┬──────┘
            │              │             │
            ▼              ▼             ▼
┌─────────────────────────────────────────────────────────────────┐
│  PostgreSQL Full-Text Search Engine                               │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  plainto_tsquery('english', 'cloud migration method')    │    │
│  │                          ▼                               │    │
│  │  Match against search_vector (tsvector):                 │    │
│  │                                                          │    │
│  │  Weight A ████████████  title, deck_name, client         │    │
│  │  Weight B ████████      summary, category, industry      │    │
│  │  Weight C ████          extracted_text, archetype        │    │
│  │  Weight D ██            section_context, slide_type      │    │
│  │                                                          │    │
│  │  Ranked by: ts_rank(search_vector, query) DESC           │    │
│  │  Indexed:   GIN index → O(log N) lookup                  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Filter predicates (AND-combined):                       │    │
│  │    taxonomy_category IN (...)                            │    │
│  │    slide_type IN (...)                                   │    │
│  │    solution_plan_layer IN (...)                          │    │
│  │    client_name IN (...)                                  │    │
│  │    approval_status = ...                                 │    │
│  │    needs_review = true/false                             │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
              ┌──────────────────────────┐
              │  Paginated results        │
              │  {items: [], total: N}    │
              │  30 per page, infinite    │
              │  scroll via Intersection  │
              │  Observer                 │
              └──────────────────────────┘
```

---

## Provider Abstraction Pattern

```
                    ┌─────────────────────┐
                    │   Interface (ABC)    │
                    │                     │
                    │  • RenderProvider   │
                    │  • AiProvider       │
                    │  • StorageProvider  │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │   Local/Dev  │  │  Production  │  │    Null/     │
    │              │  │              │  │    Mock      │
    ├──────────────┤  ├──────────────┤  ├──────────────┤
    │ LibreOffice  │  │ Cloud Render │  │ NullRender   │
    │ MockAi       │  │ Claude API   │  │ (CI/test)    │
    │ LocalStorage │  │ S3 Storage   │  │              │
    └──────────────┘  └──────────────┘  └──────────────┘

    Selected via environment variables:
      RENDER_PROVIDER=libreoffice|powerpoint|null
      AI_PROVIDER=mock|claude|enterprise
      STORAGE_BACKEND=local|s3
```
