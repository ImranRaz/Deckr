# DECKR — Engineering & Architecture Specification v1.0 FINAL

## Frontend Philosophy
The frontend MUST resemble a premium enterprise SaaS platform.

Target inspirations:
- Stripe
- Linear
- Intercom
- Airtable
- Figma
- Vercel

Avoid:
- chatbot-first UX;
- neon AI styling;
- excessive rounded corners;
- generic AI playground patterns.

## Recommended Stack

### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion (subtle only)

### Backend
- FastAPI (Python)

### Database
- PostgreSQL

### Vector Search
- pgvector

## Responsive Strategy
Desktop-first but mobile-aware.

Mobile supports:
- gallery browsing;
- search;
- pursuit review;
- slide previews.

## Core Services
- Asset Ingestion Service
- Slide Extraction Service
- Metadata Service
- Search Service
- RFP Intelligence Service
- Storyboard Service
- Slide Composition Engine
- Governance Service

## PowerPoint Composition Strategy
Supported:
- clone slides;
- replace text;
- preserve themes;
- preserve branding;
- inject placeholders.

Not supported:
- arbitrary graphic generation;
- dynamic SmartArt generation.

## PowerPoint Rendering and Export Decisions
- Local MVP slide preview rendering may use Microsoft PowerPoint on macOS to export uploaded PPTX files to PDF, then render each PDF page to a PNG thumbnail.
- This local PowerPoint dependency is a development-time renderer, not a production web-process dependency.
- Thumbnail PNGs are preview artifacts only. They support catalog cards, detail views, search results, and admin metadata review.
- The original uploaded PPTX must remain the source of truth for editable export.
- Collection export must route through a PPTX composition service that clones selected slides from their original source deck(s) into a new editable PPTX.
- Exporting slide thumbnails into a PPTX is only acceptable as a clearly marked non-editable fallback.
- Rendering and composition must stay behind swappable service interfaces so production can replace local PowerPoint automation with LibreOffice headless, a commercial SDK such as Aspose/GroupDocs, or an isolated conversion worker.
- `python-pptx` is acceptable for extraction and simple shell generation, but full-fidelity arbitrary slide cloning may require Open XML package manipulation, a dedicated PPTX SDK, or a conversion/composition worker.

## Search Strategy
Hybrid retrieval:
- vector similarity;
- metadata filtering;
- keyword fallback.

Deck-level retrieval fields:
- content type;
- source deck name;
- client name;
- industry;
- domain;
- platform;
- proposal archetype;
- offering / capability area;
- implementation context;
- confidentiality and approval status;
- reusable evidence type.

Metadata retrieval fields:
- title;
- summary;
- extracted text;
- taxonomy category;
- slide type;
- Solution Plan Pyramid layer;
- section context;
- confidence score;
- classification reason;
- needs-review flag;
- proposal archetype;
- domain;
- platform;
- approval status;
- editability score;
- tags.

Admin metadata correction:
- expose an authenticated-admin-ready API boundary for updating slide metadata;
- expose deck-level metadata correction for uploaded content before slide-by-slide review;
- allow deck-level defaults for client, industry, domain, platform, proposal archetype, content type, implementation context, and reusable evidence type;
- allow slide assets to inherit deck-level defaults while preserving slide-level overrides where needed;
- allow correction of generated title, summary, taxonomy, slide type, Solution Plan Pyramid layer, section context, review flag, archetype, domain, platform, editability, approval status, and tags;
- treat admin corrections as source-of-truth metadata for catalog search and reuse decisions.

AI/provider assumptions:
- MVP metadata intelligence must run through a provider abstraction.
- Local development uses a deterministic local metadata provider because external LLM calls may not be approved.
- The provider accepts deck context, agenda/section context, parser suggestions, and slide text, and returns structured JSON-equivalent metadata.
- Future providers may use an approved enterprise LLM, a local OpenAI-compatible model, or a document intelligence worker without changing API response fields.

Deck content type taxonomy:
- past client proposal deck;
- brand guidelines deck;
- case study deck;
- qualifications / quals deck;
- template / proposal shell deck;
- credentials or capabilities deck;
- other reusable source material.

## Deferred Scope
- SharePoint integration
- Enterprise SSO
- Multi-user collaboration
- AI-generated diagrams
- PowerPoint add-in

## MVP Sequence
MVP 1A:
- upload
- catalog
- browse
- export

MVP 1B:
- semantic retrieval
- recommendations

MVP 1C:
- RFP intelligence
- storyboard generation
- PPTX shell generation
