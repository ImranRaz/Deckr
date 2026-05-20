# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Run the full stack (two terminals)

```bash
# Terminal 1: API (FastAPI + SQLite for local dev)
npm run api:dev

# Terminal 2: Web (Next.js)
npm run dev
```

The API runs at `http://127.0.0.1:8000`, the web app at `http://127.0.0.1:3000`.

### Frontend only

```bash
npm run dev          # next dev
npm run build        # next build
npm run lint         # next lint
npm run typecheck    # tsc --noEmit
```

### API only

```bash
# Activate venv first
source .venv/bin/activate
uvicorn app.main:app --app-dir apps/api --reload --host 127.0.0.1 --port 8000
```

### Postgres (production target, optional for local dev)

```bash
docker compose up -d postgres
psql "postgresql://deckr:deckr@127.0.0.1:5432/deckr" -f apps/api/migrations/001_initial.sql
```

Local dev defaults to SQLite (`deckr_dev.db`) with no Docker required. Set `DATABASE_URL` in `.env` to switch.

### Python linting

Ruff is configured (line-length 100, Python 3.11 target). Run: `ruff check apps/api` and `ruff format apps/api`.

## Architecture

### Monorepo layout

- `apps/api/` — FastAPI backend (Python 3.11+, SQLAlchemy 2, Pydantic v2)
- `apps/web/` — Next.js 15 App Router frontend (React 19, Tailwind v3, shadcn/ui primitives)
- `docs/source-of-truth/` — PRD, engineering spec, and design system (read before major features)

### Backend structure (`apps/api/app/`)

- `models/domain.py` — SQLAlchemy ORM: SourceFile → SourceDeck → SlideAsset, plus Collection, Pursuit, Storyboard, etc.
- `schemas/domain.py` — Pydantic request/response contracts
- `api/routes/` — FastAPI route modules (catalogs, assets, upload, search, collections, export, pursuits)
- `services/` — Business logic boundaries:
  - `slide_extraction.py` — PPTX → slide records (python-pptx)
  - `thumbnails.py` — local PowerPoint → PDF → PNG pipeline (dev only, swappable)
  - `metadata.py` / `ai.py` — classification provider (mock for now, LLM-ready interface)
  - `catalog.py` — catalog queries and admin metadata operations
  - `composition.py` — PPTX export/assembly
  - `rfp.py` — RFP intelligence (brief, questions, storyboard)
  - `storage.py` — file storage abstraction
- `core/config.py` — Pydantic settings (env-driven: DATABASE_URL, STORAGE_ROOT, AI_PROVIDER)
- `db/session.py` — SQLAlchemy session factory, auto-creates schema on startup

### Frontend structure (`apps/web/`)

- `app/` — Next.js pages (file-based routing)
- `components/` — `live-*` components fetch from the real API; `ui/` has shadcn primitives
- `lib/api.ts` — typed API client; `apiUrl()` and `mediaUrl()` helpers
- `lib/types.ts` — shared TypeScript types mirroring the Pydantic schemas
- `styles/tokens.css` + `styles/semantic.css` — design token bridge from docs to Tailwind

### Data flow

1. Upload PPTX → `POST /api/upload/deck` → stores file, creates SourceFile + SourceDeck + SlideAsset records
2. Thumbnails generated via local rendering pipeline, served as static files at `/files/thumbnails/...`
3. Frontend fetches catalog/assets/collections via `lib/api.ts` → renders in gallery/card components
4. Collections export → `POST /api/export/pptx` → composition service clones slides from original PPTX

### Key design decisions

- **Slide-level intelligence**: slides are first-class; metadata exists per-slide (taxonomy, type, Solution Plan layer, confidence, tags)
- **Deck-level inheritance**: deck metadata (client, industry, domain, platform, archetype) inherited by slides unless overridden
- **AI provider abstraction**: `AI_PROVIDER=mock` uses deterministic local classifier; same interface will support enterprise LLMs
- **PPTX fidelity**: original files are source of truth for export; thumbnails are preview-only PNGs
- **No mock data in frontend**: all pages are live-data-only; empty states shown when DB is empty

## Design System

The visual system uses a warm-neutral, achromatic palette inspired by ElevenLabs (documented in `docs/source-of-truth/design-system/`):

- **Palette**: Eggshell `#fdfcfc` (background), Powder `#f5f3f1` (surface), Chalk `#e5e5e5` (borders), Gravel `#777169` (secondary text), Obsidian `#000000` (primary text/CTAs)
- **Typography**: Inter (body), Waldenburg 300 (display headings, with fallback to system), Geist Mono (technical)
- **Components**: pill buttons (9999px radius), hairline-elevation cards (16px radius), restrained shadows
- **Philosophy**: enterprise-dense, operational, catalog-first — no chatbot UI, no neon/AI aesthetics, no heavy shadows

Implementation: raw tokens in `styles/tokens.css` → semantic vars in `styles/semantic.css` → consumed by `tailwind.config.ts`.

## Product Context

DECKR is a proposal intelligence platform for consulting teams. Current build state is **MVP 1A** (upload, catalog, browse, collections, export, admin metadata). Roadmap:

- **MVP 1B**: semantic vector search (pgvector), slide recommendations
- **MVP 1C**: RFP intelligence, storyboard generation, branded PPTX shell composition

The product must feel like Stripe/Linear/Figma — not a chatbot or AI playground. AI appears as contextual actions, never as a primary interaction mode.
