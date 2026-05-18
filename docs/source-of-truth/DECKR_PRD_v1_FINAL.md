# DECKR — Product Requirements Document (PRD) v1.0 FINAL

## Product Vision
DECKR is a premium enterprise SaaS proposal intelligence platform that helps consulting teams upload proposal decks, auto-catalog reusable slides, analyze RFPs, generate clarification questions, create proposal storyboards, and assemble branded PowerPoint proposal shells.

## UX Vision
DECKR should feel like:
- Stripe
- Linear
- Intercom
- Airtable
- Figma
- Vercel

It should NOT feel like:
- an AI chatbot;
- a consumer AI playground;
- a prompt-first application.

The UI should emphasize:
- professionalism;
- clarity;
- trust;
- subtle elegance;
- information density.

## Design Principles
- SaaS-first experience
- AI embedded, not dominant
- Information-dense but elegant
- Responsive by default
- Fast navigation and retrieval

## Mobile Strategy
Desktop-first but fully responsive.

Mobile should support:
- search;
- gallery browsing;
- slide preview;
- pursuit review;
- collections review.

## Core Workflows
1. Upload & Catalog Proposal Decks
2. Browse Slide Gallery
3. Semantic Search
4. Build Slide Collections
5. Create Pursuit Workspace
6. Upload RFP Packages
7. Generate Clarification Questions
8. Generate Storyboards
9. Generate Branded Proposal Shells
10. Export PPTX

## MVP 1A Catalog Flow
- Admin or proposal team uploads a new deck.
- System stores the source file and creates a source deck record.
- System extracts each slide as an individual SlideAsset.
- System generates or assigns slide metadata, including title, summary, extracted text, taxonomy category, slide type, Solution Plan Pyramid layer, section context, confidence, review flag, proposal archetype, domain, platform, editability, approval status, and tags.
- Slide assets appear in the catalog for browsing, search, collection building, and PPTX composition.
- Uploaded source decks are browsable as catalogs with metadata search and byte-identical original file download.
- Admin users can correct generated metadata and manage tags when automated classification is incomplete or inaccurate.

## Deck-Level Content Types
DECKR must classify uploaded decks at the highest content level before or during slide review. Consulting teams reuse several distinct asset families, and the catalog must make those families searchable and governable.

Deck content types include:
- Past client proposal deck;
- Brand guidelines deck;
- Case study deck;
- Qualifications / quals deck;
- Template / proposal shell deck;
- Credentials or capabilities deck;
- Other reusable source material.

Deck-level metadata should capture:
- client name, when applicable;
- industry;
- domain;
- platform;
- proposal archetype;
- offering / capability area;
- implementation context, such as Guidewire Cloud, tier 1 client, regional insurer, or specific client;
- confidentiality and approval status;
- reusable evidence type, such as case study, qualification, proof point, credential, or brand guidance.

Slide-level assets inherit deck-level metadata by default. Individual slides may override inherited metadata only when the slide differs from the parent deck context.

## Slide-Level Intelligence Taxonomy
Slide classification should use multiple dimensions rather than one overloaded category:
- slide type, such as title slide, agenda, section opener, content slide, or closing slide;
- Solution Plan Pyramid layer, such as Vision, Capabilities and Benefits, Business & Solution Architectures, Solution Components and Scope, Effort Estimates and Assumptions, Methodology and Tools, Delivery Approach and Schedule, Governance/Roles/Responsibilities, Resource Plan, or Price and Commercial Offer;
- content category, such as client understanding, scope / requirements, methodology, migration strategy, solution architecture, delivery plan, commercials, assumptions, credentials, governance, or proposal narrative;
- section context inherited from an agenda or section opener;
- confidence score, classification reason, and needs-review flag.

For MVP local development, this intelligence is implemented as a provider-shaped local deterministic model. It does not call external LLMs, but it must preserve the same structured interface so DECKR can later swap in an approved enterprise LLM or local model without changing the catalog product model.

Example retrieval use case:
- "Do we have a case study for implementing Guidewire Cloud at a tier 1 client?"
- "Do we have quals for a specific client or industry?"
- "Which approved brand guidance slides should be used for this proposal?"

## Slide Generation Philosophy
DECKR composes slides rather than designing arbitrary visuals.

Generation strategy:
- reuse layouts;
- clone source slides;
- inject generated text;
- preserve branding.

## PowerPoint Fidelity Assumptions
- The original uploaded PPTX is the durable source of truth for reusable slide assets.
- Slide thumbnail PNGs are preview-only artifacts for catalog, search, admin review, and detail views.
- Collection export must produce a real editable PPTX assembled from the original source slides, not a PPTX made from flattened slide screenshots.
- If a flattened-image export is ever used as a fallback, it must be clearly labeled as non-editable and should not be the default DECKR export path.
- Local development may use Microsoft PowerPoint for preview rendering while the code remains isolated behind service boundaries so production can swap to LibreOffice headless, a commercial PPTX SDK, or a document conversion worker.

## Proposal Archetypes
- Guidewire Cloud Migration
- Core Implementation
- Product Rationalization
- Operating Model
- Strategy Advisory
- Managed Services

## Functional Requirements
- Upload PPTX/PDF/DOCX/XLSX
- Slide extraction
- Thumbnail generation
- Metadata generation
- Admin metadata correction
- Tag management for slide-level retrieval
- Semantic search
- Gallery browsing
- Pursuit workspaces
- Amendment handling
- Storyboard generation
- Branded PPTX generation

## Governance
- Draft
- Approved
- Restricted
- Retired

## Success Metrics
- Faster slide retrieval
- Faster proposal shell generation
- Increased reuse
- Proposal shell generation under 15 minutes
