# DECKR

DECKR is a premium enterprise SaaS proposal intelligence and PowerPoint composition platform for consulting teams. It is catalog-first: reusable slide assets, metadata, governance, search, collections, and proposal shell composition are the primary product surfaces. AI is kept behind contextual service actions rather than a chatbot interface.

## Product Scope

MVP 1A foundation:

- Upload proposal decks and source files.
- Extract PPTX slide records with text and metadata scaffolding.
- Browse a slide-level catalog.
- Search by keyword and metadata, with pgvector-ready schema for semantic retrieval.
- Build collections/deck baskets.
- Export selected assets into a PPTX shell through a composition service boundary.
- Create pursuit workspaces and scaffold RFP brief, clarification question, amendment, and storyboard workflows.

Deferred by design: SharePoint, SSO, multi-user collaboration, PowerPoint add-in, arbitrary slide design, AI-generated diagrams, feedback engines, and autonomous proposal generation.

## Source Of Truth

The initial product, engineering, and design documents are kept in `docs/source-of-truth`:

- `DECKR_PRD_v1_FINAL.md`
- `DECKR_Engineering_Spec_v1_FINAL.md`
- `design.md`

Before building major features, read them in that order. When the implementation intentionally deviates from them, update the relevant document in the same change so the requirements and design guidance stay current.

## Folder Structure

```text
.
+-- apps
|   +-- api
|   |   +-- app
|   |   |   +-- api/routes       # FastAPI route modules
|   |   |   +-- core             # settings and environment config
|   |   |   +-- db               # SQLAlchemy session/bootstrap
|   |   |   +-- models           # SourceFile, SourceDeck, SlideAsset, Pursuit, etc.
|   |   |   +-- schemas          # Pydantic API contracts
|   |   |   +-- services         # ingestion, search, AI, RFP, composition boundaries
|   |   +-- migrations           # PostgreSQL/pgvector SQL migration
|   |   +-- requirements.txt
|   +-- web
|       +-- app                  # Next.js App Router pages
|       +-- components           # SaaS shell, gallery, upload, search, UI primitives
|       +-- lib                  # typed mock data, API helpers, utilities
+-- docker-compose.yml           # Postgres + pgvector
+-- docs/source-of-truth         # PRD, engineering spec, and design guidelines
+-- .env.example
+-- package.json                 # npm workspace scripts
```

## Frontend Routes

- `/`
- `/catalog`
- `/catalog/[assetId]`
- `/search`
- `/uploads`
- `/collections` (tabs: uploaded catalogs, my collections)
- `/collections/[collectionId]`
- `/catalogs/[deckId]`
- `/pursuits`
- `/pursuits/[pursuitId]`
- `/governance`
- `/admin`

The UI uses a neutral enterprise palette, restrained borders/shadows, left navigation, dense tables/cards, slide thumbnails, and contextual AI actions.

## Backend API

- `POST /api/upload/deck`
- `GET /api/catalogs`
- `GET /api/catalogs/{id}`
- `GET /api/catalogs/{id}/download`
- `GET /api/assets`
- `GET /api/assets/{id}`
- `POST /api/search`
- `POST /api/collections`
- `POST /api/collections/{id}/items`
- `POST /api/export/pptx`
- `POST /api/pursuits`
- `POST /api/pursuits/{id}/rfp`
- `POST /api/pursuits/{id}/storyboard`
- `POST /api/pursuits/{id}/amendment`

Additional helper routes:

- `GET /health`
- `GET /api/collections`
- `GET /api/collections/{id}`
- `GET /api/pursuits`
- `GET /api/pursuits/{id}`

## Data Model

The canonical schema is in `apps/api/migrations/001_initial.sql` and includes:

- `SourceFile`
- `SourceDeck`
- `SlideAsset`
- `SlideTemplate`
- `ProposalArchetype`
- `Pursuit`
- `Requirement`
- `ClarificationQuestion`
- `Storyboard`
- `StoryboardSlide`
- `Collection`
- `CollectionItem`

`SlideAsset` includes source deck, slide number, title, summary, extracted text, thumbnail path, taxonomy, proposal archetype, domain, platform, editability score, approval status, timestamps, reuse count, and a pgvector-ready embedding column in the migration.

## Setup

Copy environment variables:

```bash
cp .env.example .env
```

Start Postgres with pgvector:

```bash
docker compose up -d postgres
```

Install frontend dependencies:

```bash
npm install
```

Create and install the API environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r apps/api/requirements.txt
```

Apply the initial Postgres migration:

```bash
psql "postgresql://deckr:deckr@127.0.0.1:5432/deckr" -f apps/api/migrations/001_initial.sql
```

Run the API:

```bash
uvicorn app.main:app --app-dir apps/api --reload --host 127.0.0.1 --port 8000
```

Run the web app:

```bash
npm run dev
```

Open `http://127.0.0.1:3000`.

## Implementation Notes

- The FastAPI app can create local development tables automatically. PostgreSQL with pgvector remains the production target.
- The catalog, search, upload history, collections, governance, admin, and asset detail pages use live FastAPI data only. Empty states are shown when no real data exists.
- `MockAiProvider` implements `classifySlide`, `summarizeSlide`, `generateRfpBrief`, `generateClarificationQuestions`, `generateStoryboard`, and `recommendSlides` equivalents behind a provider-agnostic interface.
- Slide ingestion separates the visible slide title from the reusable asset role. For example, a first-slide cover titled for a client pursuit remains searchable by that title, while its taxonomy is classified as `Title slide` with related tags such as `Cover slide`.
- Uploaded decks need deck-level content classification before slide review. Supported source families include past client proposal decks, brand guidelines decks, case studies, qualifications/quals, proposal templates, and credentials/capabilities decks.
- Deck-level metadata such as client, industry, domain, platform, proposal archetype, content type, implementation context, and reusable evidence type should be set once on the parent deck and inherited by extracted slides unless a slide needs an override.
- Catalog, search result, collection, and governance previews are metadata-first. They show reusable asset role, tags, client, approval status, editability, and slide number instead of exact slide copy; extracted text remains indexed for retrieval and admin correction.
- `GET /api/assets`, `GET /api/assets/{id}`, and `POST /api/search` return preview-safe slide assets by default. Admin tooling can request `include_content=true` when raw extracted text/title/summary is required for metadata correction.
- Admin metadata correction is organized by upload hierarchy: uploaded content/deck first, extracted slides under that content second, then the selected slide metadata form. This keeps multi-slide deck review from becoming a flat global slide queue.
- Admin deck review now includes deck-level metadata defaults for content type, client, industry, domain, platform, proposal archetype, offering, implementation context, evidence type, confidentiality, and deck approval. Slide review shows thumbnails and a larger selected-slide preview while keeping slide-specific metadata focused on category, title, summary, tags, editability, and approval.
- PPTX export is intentionally routed through `SlideCompositionEngine`. The current fallback creates a shell PPTX; the target implementation must clone source slides from the original uploaded PPTX files, preserve themes, and replace known placeholders where possible.
- PPTX text extraction is implemented with `python-pptx`.
- PPTX thumbnail rendering is implemented for local MVP using Microsoft PowerPoint on macOS to export the uploaded deck to PDF, then a bundled CoreGraphics Swift renderer converts each PDF page into a PNG slide preview served from `/files/thumbnails/...`. These PNGs are preview-only artifacts and are not the source for editable PPTX export.
- The rendering and composition boundaries are designed to be swappable. Production should replace local desktop PowerPoint automation with a server-safe renderer such as LibreOffice headless, a commercial PPTX SDK/conversion service, or an isolated document conversion worker.
- The frontend intentionally avoids mock catalog data so the upload-to-catalog workflow can be tested from the ground up.
- The active design system is consolidated under `docs/source-of-truth/design-system/`. The web app imports raw design variables through `apps/web/styles/tokens.css` and maps them into DECKR semantic variables in `apps/web/styles/semantic.css`, so future visual changes can happen centrally.
