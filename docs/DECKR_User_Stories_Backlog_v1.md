# DECKR User Stories Backlog v1

This backlog maps DECKR product, engineering, UX, functional, and non-functional requirements into trackable user stories for Codex / Cloud Code alignment.

## Story Status Legend

- **Must Have**: core MVP requirement
- **Should Have**: important v1 capability or near-term follow-on
- **Could Have**: scaffold or defer if needed

## Backlog


---

## AI Layer

### DECKR-E17-US001 — Provider-agnostic AI interface

**Priority:** Must Have  
**Area:** Backend, AI  
**User Story:** As a developer, I want an AI provider interface so DECKR can use different LLM providers later.

**Description:** Define summarize, classifySlide, generateRfpBrief, generateQuestions, generateStoryboard, recommendSlides.

**Alignment:** Engineering Spec AI Strategy

**Acceptance Criteria:** AI implementation can be swapped via config.

### DECKR-E17-US002 — Mock AI provider

**Priority:** Must Have  
**Area:** Backend, AI  
**User Story:** As a developer, I want a mock provider so the app works before real API keys are configured.

**Description:** Return deterministic mock outputs for summaries, classifications, questions, storyboards.

**Alignment:** Engineering Spec AI Strategy

**Acceptance Criteria:** AI actions work without API keys using mock output.

### DECKR-E17-US003 — Real provider adapter placeholder

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a developer, I want a real provider adapter placeholder so OpenAI or another provider can be added later.

**Description:** Create adapter with TODO and env-based activation.

**Alignment:** Engineering Spec Provider-Agnostic Layer

**Acceptance Criteria:** Adapter path is ready for implementation.

### DECKR-E17-US004 — Source-grounded generation principle

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a user, I want AI output grounded in uploaded files so recommendations remain trustworthy.

**Description:** Pass extracted RFP/source slide context to generation functions; include source references where available.

**Alignment:** PRD Retrieval Before Generation

**Acceptance Criteria:** Generated outputs reference source files or extracted context where possible.


---

## Admin

### DECKR-E16-US001 — View taxonomy

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to view taxonomy categories so I understand catalog organization.

**Description:** Admin page lists default Solution Studio taxonomy.

**Alignment:** PRD Taxonomy

**Acceptance Criteria:** Taxonomy categories are visible in Admin.

### DECKR-E16-US002 — Edit taxonomy labels

**Priority:** Could Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to edit category labels so DECKR can evolve with our terminology.

**Description:** Allow rename/add category in local config/DB.

**Alignment:** PRD Taxonomy Management future

**Acceptance Criteria:** Updated labels appear in filters and category names.

### DECKR-E16-US003 — View proposal archetypes

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to manage proposal archetypes so classification aligns to use cases.

**Description:** Admin page lists archetypes.

**Alignment:** PRD Proposal Archetypes

**Acceptance Criteria:** Archetypes are visible in Admin.

### DECKR-E16-US004 — Insurance domain pack config

**Priority:** Must Have  
**Area:** Backend, Config  
**User Story:** As an admin, I want the initial insurance/Guidewire domain pack configured so DECKR is useful for current content.

**Description:** Seed terms: Guidewire, PolicyCenter, BillingCenter, ClaimCenter, Commercial Lines, Cloud Migration.

**Alignment:** PRD Initial Domain Pack

**Acceptance Criteria:** Metadata classification uses insurance/Guidewire terms.


---

## Amendments

### DECKR-E14-US001 — Upload amendment

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to upload an amendment so new client information is captured.

**Description:** Attach new files to existing pursuit as amendment version.

**Alignment:** PRD Workflow 9

**Acceptance Criteria:** Amendment is stored and linked to pursuit.

### DECKR-E14-US002 — Change impact analysis scaffold

**Priority:** Could Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want DECKR to identify changes so I understand amendment impact.

**Description:** Compare new content against prior extracted requirements; produce ChangeImpactReport.

**Alignment:** PRD Amendment Handling

**Acceptance Criteria:** New/changed/conflicting items are listed.

### DECKR-E14-US003 — Flag impacted storyboard slides

**Priority:** Could Have  
**Area:** Backend, Frontend  
**User Story:** As a pursuit user, I want impacted storyboard slides flagged so I know what to update.

**Description:** Map changed requirements to StoryboardSlide taxonomy/recommendations.

**Alignment:** PRD Amendment Handling

**Acceptance Criteria:** Affected storyboard sections are flagged.

### DECKR-E14-US004 — Regenerate storyboard from amendment

**Priority:** Could Have  
**Area:** Backend, AI, Frontend  
**User Story:** As a pursuit user, I want to update the storyboard after amendment so proposal shell stays current.

**Description:** Action to update storyboard based on latest pursuit package.

**Alignment:** PRD Stateful Pursuit Lifecycle

**Acceptance Criteria:** Storyboard reflects amendment updates.


---

## Catalog

### DECKR-E06-US001 — Browse slide gallery

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want a visual slide gallery so I can quickly scan reusable assets.

**Description:** Show thumbnails in responsive grid with title, source deck, status, and tags.

**Alignment:** PRD Workflow 2; design.md Core UX Surface

**Acceptance Criteria:** Catalog displays a polished visual gallery.

### DECKR-E06-US002 — View slide detail

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want a slide detail page so I can inspect metadata and preview the slide.

**Description:** Show preview, source deck, metadata, extracted text, and actions.

**Alignment:** PRD Catalog Requirements

**Acceptance Criteria:** Clicking slide card opens detail page.

### DECKR-E06-US003 — Browse by taxonomy

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to browse by Solution Studio category so I can find common slide types.

**Description:** Add category filter/navigation for taxonomy.

**Alignment:** PRD Solution Studio Taxonomy

**Acceptance Criteria:** Selecting Pricing shows Pricing-category slides.

### DECKR-E06-US004 — Browse by source deck

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to browse slides by source deck so I can inspect deck contents.

**Description:** Source deck view lists all slides from a deck in order.

**Alignment:** PRD Catalog Mode

**Acceptance Criteria:** Opening a deck shows slides in original order.

### DECKR-E06-US005 — Filter gallery

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want filters so I can narrow catalog results.

**Description:** Filter by taxonomy, archetype, approval status, platform, and editability.

**Alignment:** PRD Catalog Functional Requirements

**Acceptance Criteria:** Applied filters update gallery results.

### DECKR-E06-US006 — Responsive gallery

**Priority:** Should Have  
**Area:** Frontend, Mobile  
**User Story:** As a mobile user, I want the gallery to work on mobile so I can browse slides on smaller screens.

**Description:** Gallery adapts to mobile layouts and touch preview.

**Alignment:** PRD Mobile Strategy

**Acceptance Criteria:** Catalog remains usable on mobile widths.


---

## Clarification Questions

### DECKR-E12-US001 — Generate clarification questions

**Priority:** Should Have  
**Area:** Backend, AI, Frontend  
**User Story:** As a pursuit user, I want DECKR to generate clarification questions so I can ask better client questions during Q&A.

**Description:** Generate questions with category, rationale, priority, and source requirement.

**Alignment:** PRD Workflow 6

**Acceptance Criteria:** Question log is created from RFP brief.

### DECKR-E12-US002 — Review clarification questions

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to review and edit questions so I can refine before client submission.

**Description:** Question table with edit, delete, status, priority.

**Alignment:** PRD Clarification Workflow

**Acceptance Criteria:** Generated questions can be edited and saved.

### DECKR-E12-US003 — Categorize questions

**Priority:** Should Have  
**Area:** Backend, Frontend  
**User Story:** As a pursuit user, I want questions categorized so I can organize client Q&A.

**Description:** Categories: Scope, Timeline, Data, Integration, Pricing, Compliance, Client Responsibility.

**Alignment:** PRD Clarification Categories

**Acceptance Criteria:** Each question has a category.

### DECKR-E12-US004 — Export questions

**Priority:** Could Have  
**Area:** Backend, Frontend  
**User Story:** As a pursuit user, I want to export clarification questions so I can submit them externally.

**Description:** Export to CSV for MVP.

**Alignment:** PRD Q&A Workflow

**Acceptance Criteria:** Question CSV is generated.


---

## Collections

### DECKR-E08-US001 — Create collection

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to create a slide collection so I can group reusable slides for a proposal.

**Description:** Create collection with name, description, and created date.

**Alignment:** PRD Workflow 4

**Acceptance Criteria:** New collection appears in Collections list.

### DECKR-E08-US002 — Add slide to collection

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to add slides to a collection so I can assemble a deck basket.

**Description:** Add from gallery/detail/search to selected collection.

**Alignment:** PRD Collections

**Acceptance Criteria:** Slide is added to selected collection.

### DECKR-E08-US003 — View collection slides

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to view slides in a collection so I can review the export set.

**Description:** Collection detail page shows ordered slide list and thumbnails.

**Alignment:** PRD Collections

**Acceptance Criteria:** Collection detail displays all slides.

### DECKR-E08-US004 — Reorder collection slides

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to reorder collection slides so exported deck follows my desired flow.

**Description:** Drag/drop or move up/down controls.

**Alignment:** PRD PowerPoint Export

**Acceptance Criteria:** Export follows persisted order.

### DECKR-E08-US005 — Remove slide from collection

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to remove slides from a collection so I can refine the export.

**Description:** Remove item action from collection detail.

**Alignment:** PRD Collections

**Acceptance Criteria:** Removed slide no longer appears in collection.

### DECKR-E08-US006 — Export collection to PPTX

**Priority:** Must Have  
**Area:** Backend, Frontend, PPTX  
**User Story:** As a user, I want to export a collection into PowerPoint so I can reuse selected slides.

**Description:** Generate PPTX by copying selected original slides in collection order.

**Alignment:** PRD Export; GEN requirements

**Acceptance Criteria:** Collection export creates downloadable PPTX.


---

## Dashboard

### DECKR-E18-US001 — Command center dashboard

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want a dashboard command center so I can see asset and pursuit activity quickly.

**Description:** Show counts: slide assets, uploads, collections, pursuits; recent uploads; quick actions.

**Alignment:** PRD Homepage Layout

**Acceptance Criteria:** Dashboard shows live workspace summary.

### DECKR-E18-US002 — Quick actions

**Priority:** Must Have  
**Area:** Frontend  
**User Story:** As a user, I want quick actions so I can start common tasks quickly.

**Description:** Actions: Upload deck, Browse catalog, Search catalog, Open collections, Review pursuits.

**Alignment:** PRD Homepage Layout

**Acceptance Criteria:** Quick actions navigate to correct workflow.

### DECKR-E18-US003 — Empty states

**Priority:** Should Have  
**Area:** Frontend  
**User Story:** As a new user, I want useful empty states so I know what to do first.

**Description:** Show upload/browse prompts when no data exists.

**Alignment:** design.md Component Philosophy

**Acceptance Criteria:** Empty dashboard guides user to upload a deck.


---

## Design System

### DECKR-E01-US001 — Design tokens

**Priority:** Must Have  
**Area:** Frontend, UX  
**User Story:** As a developer, I want design tokens so UI components remain visually consistent.

**Description:** Create Tailwind tokens for neutral palette, restrained accents, spacing, radius, and typography.

**Alignment:** design.md Color, Typography, Layout

**Acceptance Criteria:** Components use shared tokens rather than ad hoc styles.

### DECKR-E01-US002 — Premium SaaS visual style

**Priority:** Must Have  
**Area:** UX  
**User Story:** As a product owner, I want the UI to avoid generic AI styling so DECKR feels credible.

**Description:** Avoid neon gradients, oversized rounded corners, chatbot-first UI, and glassmorphism overload.

**Alignment:** PRD UX Vision; design.md

**Acceptance Criteria:** All pages follow a restrained enterprise SaaS visual style.

### DECKR-E01-US003 — Responsive navigation

**Priority:** Should Have  
**Area:** Frontend, Mobile  
**User Story:** As a mobile or tablet user, I want navigation to adapt gracefully so I can use DECKR on smaller screens.

**Description:** Implement collapsible sidebar and responsive top navigation behavior.

**Alignment:** PRD Mobile Strategy; Engineering Spec Responsive Strategy

**Acceptance Criteria:** Navigation remains usable at mobile widths.

### DECKR-E01-US004 — Reusable UI components

**Priority:** Must Have  
**Area:** Frontend  
**User Story:** As a developer, I want reusable components so DECKR screens are consistent.

**Description:** Build Button, Card, Badge, DataTable, Drawer, EmptyState, SlideCard, FileDropzone, and PageHeader components.

**Alignment:** Engineering Spec Frontend Experience

**Acceptance Criteria:** Pages import reusable primitives rather than duplicating component code.

### DECKR-E01-US005 — Accessibility baseline

**Priority:** Should Have  
**Area:** Frontend, NFR  
**User Story:** As a user, I want accessible controls so DECKR is usable with keyboard and screen readers.

**Description:** Support focus states, labels, keyboard navigation, and adequate contrast.

**Alignment:** design.md Accessibility

**Acceptance Criteria:** Primary actions and nav items are keyboard reachable with visible focus states.


---

## Governance

### DECKR-E15-US001 — Approval status on slide

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As an admin, I want each slide to have approval status so reuse can be governed.

**Description:** Statuses: Draft, Approved, Restricted, Retired.

**Alignment:** PRD Governance

**Acceptance Criteria:** New slides default to Draft.

### DECKR-E15-US002 — Governance queue

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want a governance queue so I can review newly ingested slides.

**Description:** List Draft slides with quick status update actions.

**Alignment:** PRD Governance

**Acceptance Criteria:** Draft slides appear in Governance queue.

### DECKR-E15-US003 — Approve slide

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to mark slides approved so they are available for confident reuse.

**Description:** Update status to Approved from detail or queue.

**Alignment:** PRD Governance

**Acceptance Criteria:** Approved status appears in catalog and filters.

### DECKR-E15-US004 — Restrict slide

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to restrict sensitive slides so they are not reused accidentally.

**Description:** Update status to Restricted and show warning in catalog/export.

**Alignment:** PRD Governance

**Acceptance Criteria:** Restricted slides show warning before export.

### DECKR-E15-US005 — Retire slide

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to retire outdated slides so stale content is not used.

**Description:** Update status to Retired and hide from default catalog unless included.

**Alignment:** PRD Governance

**Acceptance Criteria:** Retired slides are excluded from default results.


---

## Local Authentication

### DECKR-E02-US001 — Single admin login

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As the admin, I want a simple local login so my local DECKR instance is protected.

**Description:** Implement basic local auth with one admin user; no SSO.

**Alignment:** PRD Non-Goals; Engineering Spec Authentication

**Acceptance Criteria:** Valid credentials allow app access.

### DECKR-E02-US002 — Protected routes

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As the admin, I want app routes protected so unauthenticated users cannot access content.

**Description:** Protect app pages and API endpoints with session/token auth.

**Alignment:** Engineering Spec Authentication

**Acceptance Criteria:** Logged-out users are redirected or receive unauthorized responses.

### DECKR-E02-US003 — Logout

**Priority:** Should Have  
**Area:** Frontend  
**User Story:** As the admin, I want to log out so I can end my session.

**Description:** Add logout action in user menu.

**Alignment:** Engineering Spec Authentication

**Acceptance Criteria:** Logout clears session and blocks protected routes.


---

## Metadata

### DECKR-E05-US001 — Generate slide title

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want DECKR to infer slide titles so catalog cards are meaningful.

**Description:** Use title placeholder or first prominent text; fallback to Slide N.

**Alignment:** PRD Metadata Model

**Acceptance Criteria:** SlideAsset.title is populated.

### DECKR-E05-US002 — Generate slide summary

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a user, I want summaries so I can understand a slide without opening it.

**Description:** Generate or mock summary from extracted text.

**Alignment:** PRD Metadata Model

**Acceptance Criteria:** Slide summary is available after ingestion.

### DECKR-E05-US003 — Classify Solution Studio taxonomy

**Priority:** Must Have  
**Area:** Backend, AI/Rules  
**User Story:** As a user, I want slides mapped to categories so I can browse by Solution Studio structure.

**Description:** Classify into Executive Summary, Vision, Architecture, Governance, Pricing, Roadmaps, etc.

**Alignment:** PRD Solution Studio Taxonomy

**Acceptance Criteria:** Roadmap slides are categorized as Roadmaps/Approach.

### DECKR-E05-US004 — Classify proposal archetype

**Priority:** Must Have  
**Area:** Backend, AI/Rules  
**User Story:** As a user, I want slides tagged by archetype so I can filter relevant content.

**Description:** Classify Cloud Migration, Product Rationalization, Operating Model, Strategy Advisory, etc.

**Alignment:** PRD Proposal Archetypes

**Acceptance Criteria:** Guidewire migration slides are tagged Guidewire Cloud Migration.

### DECKR-E05-US005 — Assign domain and platform tags

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want domain/platform tags so insurance/Guidewire content can be filtered.

**Description:** Assign Insurance domain and Guidewire/PolicyCenter/ClaimCenter/BillingCenter tags when detected.

**Alignment:** PRD Initial Domain Pack

**Acceptance Criteria:** Slides mentioning ClaimCenter receive ClaimCenter tag.

### DECKR-E05-US006 — Calculate editability score

**Priority:** Should Have  
**Area:** Backend  
**User Story:** As a user, I want to know whether a slide is easily editable so I understand reuse effort.

**Description:** Score High/Medium/Low/Static based on editable objects vs images/grouped elements.

**Alignment:** PRD Slide Editability Model

**Acceptance Criteria:** Image-only slides are Static or Low.

### DECKR-E05-US007 — Manual metadata editing

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to edit slide metadata so classifications can be corrected.

**Description:** Allow editing title, taxonomy, archetype, domain, and approval status.

**Alignment:** PRD Governance; Metadata Model

**Acceptance Criteria:** Updated metadata appears in catalog and filters.


---

## NFR

### DECKR-E19-US001 — Performance baseline

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want fast page loads and search so DECKR feels like premium SaaS.

**Description:** Target search under 2 seconds for MVP data volumes.

**Alignment:** PRD Success Metrics

**Acceptance Criteria:** Search returns within target on MVP dataset.

### DECKR-E19-US002 — Async processing

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want long-running ingestion to run asynchronously so the UI does not freeze.

**Description:** Use background job/task queue pattern for ingestion and export.

**Alignment:** Engineering Spec Ingestion Pipeline

**Acceptance Criteria:** Deck upload returns processing status instead of blocking.

### DECKR-E19-US003 — Observability logs

**Priority:** Should Have  
**Area:** Backend  
**User Story:** As a developer, I want structured logs so ingestion/export issues can be debugged.

**Description:** Log upload, extraction, AI calls, export failures.

**Alignment:** NFR Observability

**Acceptance Criteria:** Key events are logged for jobs.

### DECKR-E19-US004 — Error handling UX

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want understandable errors so I can recover from failures.

**Description:** User-friendly messages for upload, processing, export, AI failures.

**Alignment:** NFR Error Handling

**Acceptance Criteria:** Failed actions show clear recovery guidance.

### DECKR-E19-US005 — Responsive baseline

**Priority:** Should Have  
**Area:** Frontend, Mobile  
**User Story:** As a mobile user, I want basic screens to render well so I can review assets from mobile.

**Description:** Test Home, Catalog, Search, Slide Detail, Collections, Pursuit overview on mobile widths.

**Alignment:** PRD Mobile Strategy

**Acceptance Criteria:** Core review workflows are usable on mobile.

### DECKR-E19-US006 — Data integrity

**Priority:** Must Have  
**Area:** Backend, Database  
**User Story:** As a user, I want uploads and catalog records to remain consistent so I can trust the library.

**Description:** Use transactions where needed; prevent orphan records; handle failed jobs.

**Alignment:** NFR Data Integrity

**Acceptance Criteria:** Failed ingestion leaves consistent job/source state.

### DECKR-E19-US007 — Security baseline

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As an admin, I want basic local security so my local DECKR library is not open by default.

**Description:** Protect API, validate uploads, avoid exposing arbitrary file paths.

**Alignment:** Engineering Spec Security

**Acceptance Criteria:** Unauthenticated API requests are unauthorized.


---

## Platform Foundation

### DECKR-E00-US001 — Project scaffolding

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a developer, I want a clean DECKR app scaffold so future features can be built consistently.

**Description:** Create Next.js frontend, FastAPI backend, shared config, env files, README, and local dev scripts.

**Alignment:** PRD MVP Scope; Engineering Spec Recommended Stack

**Acceptance Criteria:** Repo runs locally with frontend/backend health checks after README setup.

### DECKR-E00-US002 — Environment configuration

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a developer, I want environment-based configuration so local and future production settings are separated.

**Description:** Define .env support for DB, storage path, AI provider config, upload limits, and app URLs.

**Alignment:** Engineering Spec Configuration; NFR

**Acceptance Criteria:** Services read config from environment variables with no hardcoded secrets.

### DECKR-E00-US003 — Database initialization

**Priority:** Must Have  
**Area:** Backend, Database  
**User Story:** As a developer, I want repeatable database migrations so schema setup is reliable.

**Description:** Create migrations for SourceFile, SourceDeck, SlideAsset, Collection, Pursuit, Requirement, Storyboard, and related tables.

**Alignment:** Engineering Spec Data Model

**Acceptance Criteria:** A blank DB can be migrated successfully with all MVP tables and indexes created.

### DECKR-E00-US004 — Local file storage abstraction

**Priority:** Must Have  
**Area:** Backend, Storage  
**User Story:** As a developer, I want a storage abstraction so v1 can use local storage and later support object storage.

**Description:** Implement file storage interface with local adapter for originals, thumbnails, and generated decks.

**Alignment:** Engineering Spec Storage Strategy

**Acceptance Criteria:** Uploaded files are stored and retrieved through the storage service.

### DECKR-E00-US005 — App shell layout

**Priority:** Must Have  
**Area:** Frontend, UX  
**User Story:** As a user, I want a premium SaaS app shell so DECKR feels like a professional enterprise platform.

**Description:** Implement left navigation, top bar, global search area, responsive content region, and layout primitives.

**Alignment:** PRD UX Vision; design.md

**Acceptance Criteria:** App displays Home, Catalog, Search, Pursuits, Collections, Uploads, Governance, and Admin navigation.


---

## PowerPoint Composition

### DECKR-E09-US001 — Clone original slide

**Priority:** Must Have  
**Area:** Backend, PPTX  
**User Story:** As a user, I want exported slides to preserve formatting so output is useful immediately.

**Description:** Clone source slides as faithfully as possible into output deck.

**Alignment:** PRD Slide Generation Philosophy

**Acceptance Criteria:** Exported slides preserve visual formatting as much as feasible.

### DECKR-E09-US002 — Preserve source deck theme

**Priority:** Should Have  
**Area:** Backend, PPTX  
**User Story:** As a user, I want exported slides to retain professional formatting so outputs remain branded.

**Description:** Preserve master/theme where feasible or use selected template deck.

**Alignment:** Engineering Spec Export Strategy

**Acceptance Criteria:** Export does not visibly degrade slide styling.

### DECKR-E09-US003 — Placeholder replacement foundation

**Priority:** Should Have  
**Area:** Backend, PPTX  
**User Story:** As a user, I want placeholder replacement so generated shells can be customized.

**Description:** Replace text tokens like {{client_name}} where present.

**Alignment:** PRD Template-Driven Composition

**Acceptance Criteria:** Provided token data replaces placeholder text.

### DECKR-E09-US004 — Generate proposal shell from storyboard

**Priority:** Should Have  
**Area:** Backend, Frontend, PPTX  
**User Story:** As a pursuit user, I want DECKR to generate a branded proposal shell so I have a starting deck.

**Description:** Assemble storyboard recommendations and templates into PPTX.

**Alignment:** PRD Workflow 8

**Acceptance Criteria:** Storyboard generates downloadable proposal shell.

### DECKR-E09-US005 — Flag manual edit needed

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want DECKR to flag low-editability slides so I know what needs manual cleanup.

**Description:** Show editability warnings in storyboard/export review.

**Alignment:** PRD Slide Editability Model

**Acceptance Criteria:** Static/Low slides are flagged before export.

### DECKR-E09-US006 — Export error handling

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As a user, I want clear export errors so I can resolve file issues.

**Description:** Return clear error and keep collection intact if export fails.

**Alignment:** NFR Error Handling

**Acceptance Criteria:** Failed export shows error and preserves collection.


---

## Pursuits

### DECKR-E10-US001 — Create pursuit workspace

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to create a pursuit workspace so RFP work is organized.

**Description:** Create Pursuit with name, client, domain, status, due date, description.

**Alignment:** PRD Workflow 5

**Acceptance Criteria:** New pursuit appears in Pursuits list.

### DECKR-E10-US002 — View pursuit dashboard

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want a pursuit dashboard so I can track RFP files, brief, questions, and storyboard.

**Description:** Pursuit detail shows files, brief, requirements, questions, storyboard, and actions.

**Alignment:** PRD Stateful Pursuit Lifecycle

**Acceptance Criteria:** Pursuit page shows all related work products.

### DECKR-E10-US003 — Attach RFP package

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to attach multiple RFP files so DECKR can analyze the full package.

**Description:** Upload PDF/DOCX/XLSX/PPTX/TXT to pursuit.

**Alignment:** PRD RFP Support

**Acceptance Criteria:** Uploaded files appear in RFP package list.

### DECKR-E10-US004 — Pursuit status tracking

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want statuses so I can track progress.

**Description:** Statuses: Draft, Analyzing, Brief Ready, Storyboard Ready, Exported, Archived.

**Alignment:** PRD Pursuit Workflow

**Acceptance Criteria:** Status updates as workflow actions complete.

### DECKR-E10-US005 — Recent pursuits on home

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want recent pursuits visible on Home so I can resume work quickly.

**Description:** Show recent pursuit cards/list on dashboard.

**Alignment:** PRD Homepage Layout

**Acceptance Criteria:** Recent pursuits appear on Home.


---

## RFP Intelligence

### DECKR-E11-US001 — Extract text from RFP files

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a pursuit user, I want DECKR to extract text from RFP documents so the system can analyze them.

**Description:** Extract content from PDF/DOCX/XLSX/PPTX/TXT.

**Alignment:** PRD RFP Support; Engineering Spec RFP Analysis

**Acceptance Criteria:** RFP package produces extracted text per file.

### DECKR-E11-US002 — Generate RFP brief

**Priority:** Should Have  
**Area:** Backend, AI, Frontend  
**User Story:** As a pursuit user, I want an RFP brief so I quickly understand the opportunity.

**Description:** Generate summary: client ask, scope, timeline, deliverables, response requirements.

**Alignment:** PRD Workflow 5

**Acceptance Criteria:** Structured brief is saved and displayed.

### DECKR-E11-US003 — Extract requirements

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want requirements extracted so I can track what the proposal must address.

**Description:** Create Requirement records with text, source file, category, priority/confidence.

**Alignment:** PRD RFP-001

**Acceptance Criteria:** Requirement records include source references.

### DECKR-E11-US004 — Extract key dates

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want key dates extracted so proposal deadlines are visible.

**Description:** Extract due date, Q&A deadline, submission deadline, presentation date where available.

**Alignment:** PRD RFP Intelligence

**Acceptance Criteria:** Key dates appear in pursuit brief.

### DECKR-E11-US005 — Extract evaluation criteria

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want evaluation criteria extracted so proposal aligns to scoring.

**Description:** Identify scoring criteria and weighting if present.

**Alignment:** PRD RFP-002

**Acceptance Criteria:** Evaluation criteria appear in the RFP brief.

### DECKR-E11-US006 — Generate assumptions

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want DECKR to identify assumptions so unresolved scope can be managed.

**Description:** Generate assumptions based on missing or ambiguous details.

**Alignment:** PRD RFP-004

**Acceptance Criteria:** Assumption records are suggested from ambiguity.

### DECKR-E11-US007 — Generate risks

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want risks identified so the response can account for them.

**Description:** Generate risk list around scope, timeline, integrations, pricing, dependencies.

**Alignment:** PRD RFP-005

**Acceptance Criteria:** Risk list includes rationale.


---

## Search

### DECKR-E07-US001 — Keyword search

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want keyword search so I can find slides by known terms.

**Description:** Search title, summary, extracted text, notes, and source deck.

**Alignment:** PRD Workflow 3; SRCH-001

**Acceptance Criteria:** Searching pricing assumptions returns matching slides.

### DECKR-E07-US002 — Semantic search foundation

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a user, I want semantic search so I can find conceptually relevant slides.

**Description:** Create embeddings pipeline and pgvector storage; mock embeddings acceptable initially.

**Alignment:** Engineering Spec Search Strategy

**Acceptance Criteria:** Semantic search ranks results by similarity when embeddings exist.

### DECKR-E07-US003 — Search result cards

**Priority:** Must Have  
**Area:** Frontend  
**User Story:** As a user, I want search results as slide cards so results are visual.

**Description:** Render result cards with thumbnail, match info, tags, and source deck.

**Alignment:** PRD Search UX

**Acceptance Criteria:** Search results show visual cards and metadata.

### DECKR-E07-US004 — Metadata-filtered search

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to combine search and filters so I can narrow results.

**Description:** Search endpoint accepts taxonomy, archetype, status, platform filters.

**Alignment:** PRD Search Requirements

**Acceptance Criteria:** Search plus Guidewire filter returns Guidewire-tagged results.

### DECKR-E07-US005 — Similar slide search

**Priority:** Should Have  
**Area:** Frontend, Backend, AI  
**User Story:** As a user, I want to find similar slides so I can compare alternatives.

**Description:** From slide detail, run similarity query using embeddings/metadata.

**Alignment:** PRD Search Types

**Acceptance Criteria:** Find Similar shows related slides.

### DECKR-E07-US006 — Global search box

**Priority:** Should Have  
**Area:** Frontend  
**User Story:** As a user, I want global search from the app shell so I can search from anywhere.

**Description:** Top search navigates to Search page/results.

**Alignment:** PRD Homepage Layout

**Acceptance Criteria:** Top bar search displays results.


---

## Slide Extraction

### DECKR-E04-US001 — Split PPTX into slide assets

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want DECKR to split decks into slide-level assets so individual slides can be found and reused.

**Description:** Process PPTX and create one SlideAsset per slide.

**Alignment:** PRD Slide-Level Intelligence; ING-002

**Acceptance Criteria:** A 30-slide deck creates 30 SlideAsset records.

### DECKR-E04-US002 — Generate slide thumbnails

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As a user, I want slide thumbnails so I can visually browse the catalog.

**Description:** Generate and store preview images for each slide.

**Alignment:** PRD Catalog Requirements

**Acceptance Criteria:** Each extracted slide has a thumbnail visible in the gallery.

### DECKR-E04-US003 — Extract slide text

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want slide text extracted so search can find relevant slides.

**Description:** Extract visible text from shapes and tables.

**Alignment:** PRD Search Requirements

**Acceptance Criteria:** Text-bearing slides populate extractedText.

### DECKR-E04-US004 — Extract speaker notes

**Priority:** Should Have  
**Area:** Backend  
**User Story:** As a user, I want speaker notes extracted so hidden proposal context is searchable.

**Description:** Extract notes where available and associate them with SlideAsset.

**Alignment:** PRD Ingestion

**Acceptance Criteria:** Slides with notes store those notes.

### DECKR-E04-US005 — Track ingestion job status

**Priority:** Must Have  
**Area:** Backend, Frontend  
**User Story:** As a user, I want to know whether ingestion succeeded or failed so I can trust the catalog.

**Description:** Create IngestionJob with queued, processing, completed, failed statuses.

**Alignment:** Engineering Spec Ingestion Pipeline

**Acceptance Criteria:** Failed ingestion shows status and error details.

### DECKR-E04-US006 — Handle extraction failures gracefully

**Priority:** Should Have  
**Area:** Backend  
**User Story:** As a user, I want partial failures handled gracefully so one bad slide does not block the entire deck.

**Description:** Continue processing valid slides and mark failed slides/jobs clearly.

**Alignment:** NFR Error Handling

**Acceptance Criteria:** Valid slides are cataloged even if some slides fail.


---

## Storyboard

### DECKR-E13-US001 — Generate proposal storyboard

**Priority:** Should Have  
**Area:** Backend, AI, Frontend  
**User Story:** As a pursuit user, I want DECKR to generate a storyboard so I have a proposal structure.

**Description:** Generate Storyboard and StoryboardSlide records from RFP brief and archetype.

**Alignment:** PRD Workflow 7; SB-001

**Acceptance Criteria:** Storyboard sections and slides are created.

### DECKR-E13-US002 — Map storyboard to taxonomy

**Priority:** Should Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want storyboard slides mapped to Solution Studio taxonomy so the proposal follows methodology.

**Description:** Each StoryboardSlide has taxonomy category and purpose.

**Alignment:** PRD Solution Studio Taxonomy

**Acceptance Criteria:** Each storyboard slide maps to taxonomy.

### DECKR-E13-US003 — Recommend reusable slides

**Priority:** Should Have  
**Area:** Backend, Search, AI  
**User Story:** As a pursuit user, I want DECKR to recommend source slides for each storyboard slide so I can reuse prior work.

**Description:** Use retrieval to link candidate SlideAssets to StoryboardSlide.

**Alignment:** PRD Retrieval Before Generation

**Acceptance Criteria:** Relevant source slides are recommended for storyboard needs.

### DECKR-E13-US004 — Edit storyboard slide

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to edit storyboard slides so I can tailor the proposal flow.

**Description:** Edit title, objective, notes, selected source asset, and order.

**Alignment:** PRD Storyboard Workflow

**Acceptance Criteria:** Storyboard slide edits are saved.

### DECKR-E13-US005 — Reorder storyboard

**Priority:** Could Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to reorder storyboard slides so proposal flow can be refined.

**Description:** Drag/drop or move controls for storyboard order.

**Alignment:** PRD Storyboard Workflow

**Acceptance Criteria:** Storyboard order persists.

### DECKR-E13-US006 — Generate draft slide text

**Priority:** Could Have  
**Area:** Backend, AI  
**User Story:** As a pursuit user, I want draft text for generated shell slides so the shell has usable starting content.

**Description:** Generate concise title/body bullets for template slides.

**Alignment:** PRD Slide Generation

**Acceptance Criteria:** Draft text is generated when no source slide is selected.


---

## Uploads

### DECKR-E03-US001 — Upload proposal deck

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a Solution Studio user, I want to upload a PPTX proposal deck so DECKR can catalog its slides.

**Description:** Create upload page and API for PPTX deck upload; store SourceFile and SourceDeck records.

**Alignment:** PRD Workflow 1; ING-001

**Acceptance Criteria:** PPTX upload creates source file and deck records.

### DECKR-E03-US002 — Upload file validation

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a user, I want invalid files rejected so the ingestion pipeline remains stable.

**Description:** Validate extension, size, MIME type, and return clear errors.

**Alignment:** PRD Functional Requirements; NFR

**Acceptance Criteria:** Unsupported files are rejected with clear validation messages.

### DECKR-E03-US003 — Upload progress state

**Priority:** Should Have  
**Area:** Frontend  
**User Story:** As a user, I want visible upload progress so I know the file is being processed.

**Description:** Display upload progress and ingestion status states.

**Alignment:** PRD UX Goals

**Acceptance Criteria:** Large uploads show progress and processing state.

### DECKR-E03-US004 — Recent uploads list

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a user, I want to see recent uploads so I can confirm what has been cataloged.

**Description:** Show recent source decks with slide counts and cataloging status.

**Alignment:** PRD Homepage Layout

**Acceptance Criteria:** Home and Uploads pages list uploaded decks.

### DECKR-E03-US005 — Upload RFP files

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a pursuit user, I want to upload PDF, DOCX, XLSX, PPTX, and TXT files to a pursuit so DECKR can analyze the package.

**Description:** Support multi-file RFP package upload to pursuit workspace.

**Alignment:** PRD Workflow 5; RFP Support

**Acceptance Criteria:** Supported RFP files are attached to the pursuit.


---

## Knowledge Assets

### DECKR-E20-US001 — Upload knowledge document

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a practice user, I want to upload Excel, PDF, and DOCX files as knowledge assets so practice documents are centralized in DECKR.

**Description:** Upload non-PPTX files (xlsx, pdf, docx) via a document upload endpoint. Store as SourceFile and create KnowledgeAsset records. Auto-detect file type and route through appropriate extraction pipeline.

**Alignment:** Practice Knowledge Repository; extends PRD Catalog-First Philosophy

**Acceptance Criteria:** Uploading an .xlsx, .pdf, or .docx file creates SourceFile and KnowledgeAsset records with extracted content.

### DECKR-E20-US002 — Extract Excel content (per sheet)

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a practice user, I want DECKR to extract all data from each Excel sheet so every row and column is searchable.

**Description:** Use openpyxl to read each sheet. Create one KnowledgeAsset per sheet. Store column_headers, full_rows (all data as JSON), sample_rows (first 5 for preview), and extracted_text (flattened key-value format for FTS).

**Alignment:** Practice Knowledge Repository; content-level search

**Acceptance Criteria:** A 3-sheet Excel file creates 3 KnowledgeAsset records, each with all rows stored and full text searchable.

### DECKR-E20-US003 — Extract PDF content

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a practice user, I want DECKR to extract text from PDF files so documentation content is searchable.

**Description:** Use pdfplumber to extract text from all pages. Store page_count and full extracted_text. Create one KnowledgeAsset per file.

**Alignment:** Practice Knowledge Repository

**Acceptance Criteria:** Uploading a PDF creates a KnowledgeAsset with full text content and page count.

### DECKR-E20-US004 — Extract DOCX content

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a practice user, I want DECKR to extract text from Word documents so documentation is searchable.

**Description:** Use python-docx to extract paragraphs, headings, and table text. Preserve heading structure in extracted_text. Create one KnowledgeAsset per file.

**Alignment:** Practice Knowledge Repository

**Acceptance Criteria:** Uploading a DOCX creates a KnowledgeAsset with heading-aware extracted text.

### DECKR-E20-US005 — Knowledge asset data model

**Priority:** Must Have  
**Area:** Backend, Database  
**User Story:** As a developer, I want a knowledge_assets table so non-slide assets have proper storage with shared metadata vocabulary.

**Description:** Create knowledge_assets table with: asset_kind, title, summary, extracted_text, sheet_name, row_count, column_headers, sample_rows, full_rows, page_count, taxonomy_category, domain, platform, tags, approval_status, confidence_score, needs_review, hidden_from_gallery, search_vector, timestamps. Single table for all document formats.

**Alignment:** Architecture plan; parallel to slide_assets

**Acceptance Criteria:** Migration creates table; ORM model maps correctly; existing slide_assets table unchanged.

### DECKR-E20-US006 — Knowledge asset metadata classification

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a practice user, I want uploaded knowledge assets auto-classified so they have useful metadata from day one.

**Description:** Reuse keyword-matching approach from MetadataService. Detect domain/platform from content (Guidewire keywords). Assign taxonomy_category: API Reference, Platform Documentation, Configuration Guide, Best Practices, Architecture Reference.

**Alignment:** Same pattern as slide classification; deterministic Layer 1

**Acceptance Criteria:** Uploaded API list Excel auto-classified with domain: Insurance, platform: Guidewire, category: API Reference.

### DECKR-E20-US007 — Knowledge asset catalog cards

**Priority:** Must Have  
**Area:** Frontend  
**User Story:** As a practice user, I want knowledge assets to appear in the catalog gallery so I can browse all practice assets in one place.

**Description:** Add asset type toggle to catalog workspace: Slides | Documents | All. Render knowledge asset cards with file-type icon (Excel green, PDF red, Word blue), title, mini data grid preview (for spreadsheets), summary excerpt (for docs), and domain/platform pills.

**Alignment:** Same catalog, type toggle UX decision

**Acceptance Criteria:** Toggling to Documents shows knowledge asset cards; toggling to All shows both slides and documents.

### DECKR-E20-US008 — Knowledge asset detail page

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As a practice user, I want a detail page for knowledge assets so I can view full content and metadata.

**Description:** For Excel/reference_data: full interactive table view (all rows, column-sortable). For PDF/DOCX: full extracted text display. Metadata sidebar with domain, platform, tags, approval status. Download original file button.

**Alignment:** Parallel to slide detail page

**Acceptance Criteria:** Clicking an Excel knowledge asset card opens a page with full table data and metadata sidebar.

### DECKR-E20-US009 — Knowledge asset admin editor

**Priority:** Must Have  
**Area:** Frontend, Backend  
**User Story:** As an admin, I want to edit knowledge asset metadata so I can correct or enrich auto-classifications.

**Description:** Admin editor for knowledge assets: title, summary, taxonomy_category, domain, platform, tags, approval_status, needs_review, hidden_from_gallery. Preview shows full data table (Excel) or text block (PDF/DOCX). No slide-specific fields (slide_type, solution_plan_layer, editability_score).

**Alignment:** Mirrors slide admin editor with adapted fields

**Acceptance Criteria:** Admin can edit metadata on a knowledge asset; changes persist and appear in catalog filters.

### DECKR-E20-US010 — Knowledge asset FTS search

**Priority:** Must Have  
**Area:** Backend  
**User Story:** As a practice user, I want to search knowledge assets by content so I can find specific APIs, procedures, or documentation by what's inside the file.

**Description:** Add search_vector (tsvector) to knowledge_assets with weighted fields: title (A), summary (B), taxonomy_category (B), extracted_text (C). GIN index. Auto-update trigger. Search endpoint queries knowledge_assets alongside or separately from slide_assets.

**Alignment:** Same FTS approach as slide search; PostgreSQL tsvector + GIN

**Acceptance Criteria:** Searching "ClaimCenter createClaim" returns the knowledge asset containing that API in its extracted content.

### DECKR-E20-US011 — Knowledge assets in admin content library

**Priority:** Should Have  
**Area:** Frontend  
**User Story:** As an admin, I want to see knowledge assets alongside decks in the admin content library so I can manage all uploaded content in one place.

**Description:** Admin metadata editor Panel 0 shows both uploaded decks (with slide thumbnails) and uploaded documents (with file-type icon + sheet/page count). Documents link to the knowledge asset editor.

**Alignment:** Unified admin experience

**Acceptance Criteria:** Admin content library shows both decks and knowledge documents; clicking a document opens the knowledge asset editor.

### DECKR-E20-US012 — Knowledge asset filter facets

**Priority:** Should Have  
**Area:** Frontend, Backend  
**User Story:** As a practice user, I want to filter knowledge assets by domain, platform, and category so I can narrow results.

**Description:** Extend facets endpoint to return knowledge asset dimensions. Filter panel applies same filters (domain, platform, taxonomy_category, approval_status) to knowledge assets view.

**Alignment:** Same filter UX as slide catalog

**Acceptance Criteria:** Filtering by platform: Guidewire in Documents view returns only Guidewire-related knowledge assets.

### DECKR-E20-US013 — SharePoint connector (future scaffold)

**Priority:** Could Have  
**Area:** Backend  
**User Story:** As a practice user, I want DECKR to eventually index documents from SharePoint so I don't have to manually upload everything.

**Description:** Add source_origin field to source_files (upload | sharepoint | onedrive). Design crawler service interface. DECKR indexes external content and owns the metadata/search layer on top. Deferred implementation.

**Alignment:** PRD deferred scope; architecture readiness

**Acceptance Criteria:** source_origin field exists; SharePoint connector interface is defined but not implemented.
