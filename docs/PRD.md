# DECKR — Detailed Product Requirements Document (PRD)

## Version 2.0

## Status: Draft for MVP Build

## Product Owner: DECKR Founding Team

## Last Updated: 2026

---

# 1. Executive Summary

## Product Name

DECKR

## Product Category

Enterprise SaaS / Proposal Intelligence / Knowledge Management / AI-Assisted Proposal Assembly

## Product Vision

DECKR is a premium enterprise SaaS proposal intelligence platform that transforms historical proposal knowledge into reusable consulting intelligence.

The platform enables consulting teams to:

* upload and catalog proposal decks;
* search and browse reusable slides;
* analyze RFP packages;
* generate clarification questions;
* build proposal storyboards;
* assemble branded PowerPoint proposal shells using reusable assets and templates.

DECKR is designed to become the operational layer between:

* historical proposal content;
* consulting methodologies;
* pursuit workflows;
* AI-assisted proposal generation.

The platform is initially focused on insurance and Guidewire consulting proposals, but the architecture should remain extensible to broader consulting domains.

---

# 2. Problem Statement

## Current State

Most consulting proposal organizations manage reusable proposal assets through:

* SharePoint folders;
* PowerPoint decks;
* email requests;
* tribal knowledge;
* manual search;
* human memory.

Proposal assembly workflows are highly repetitive and inefficient.

Typical process today:

1. Partner requests proposal support.
2. Proposal team receives RFP documents.
3. Team manually searches old decks.
4. Team copies reusable slides.
5. Team rebuilds storyline manually.
6. Team creates proposal shell from scratch.
7. Final proposal is archived with limited reusability.

This creates several operational problems.

---

## Current Problems

### Knowledge Fragmentation

Proposal knowledge is trapped inside PowerPoint files.

### Slide Retrieval Inefficiency

Users must search manually through folders and decks.

### Dependency on Tribal Knowledge

Proposal quality depends heavily on knowing:

* who created prior decks;
* where decks are stored;
* which slides are reusable.

### Proposal Rework

Proposal teams repeatedly recreate:

* timelines;
* governance slides;
* pricing structures;
* methodologies;
* executive summaries.

### Inconsistent Proposal Quality

Different proposal teams create inconsistent outputs.

### No Structured RFP Intelligence

RFP analysis is mostly manual.

### No Continuous Learning Loop

Completed proposals are not operationalized into reusable intelligence.

---

# 3. Product Vision

## Strategic Vision

DECKR should become:

> “The operating system for consulting proposal intelligence and proposal assembly.”

The platform should:

* continuously ingest proposal knowledge;
* operationalize reusable consulting assets;
* support fast proposal assembly;
* preserve institutional knowledge;
* reduce proposal cycle time;
* improve proposal consistency.

---

## Product Positioning

DECKR is NOT:

* a chatbot;
* a generic AI playground;
* a simple file repository;
* a PowerPoint editor.

DECKR IS:

* a proposal intelligence platform;
* a slide-level knowledge system;
* a pursuit workspace;
* a branded proposal shell generator;
* a premium enterprise SaaS product.

---

# 4. Product Principles

## 4.1 Catalog-First Philosophy

DECKR must provide value even when users are NOT responding to an RFP.

Users should be able to:

* browse slides;
* search reusable content;
* export reusable assets;
* build collections.

The catalog is a first-class capability.

---

## 4.2 Slide-Level Intelligence

Slides are first-class objects.

Users usually want:

* one roadmap slide;
* one governance slide;
* one pricing structure;
* one case study.

Not an entire deck.

Therefore:

* DECKR indexes slides individually;
* metadata exists at slide level;
* search operates at slide level.

---

## 4.3 AI Embedded, Not Dominant

DECKR should NOT feel like an AI chatbot.

AI should appear as:

* contextual actions;
* intelligent recommendations;
* workflow enhancements.

Examples:

* “Generate clarification questions”
* “Suggest similar slides”
* “Generate storyboard”
* “Analyze amendment”

NOT:

* giant chat interfaces;
* prompt-first workflows.

---

## 4.4 Retrieval Before Generation

DECKR should prioritize:

1. reusable historical assets;
2. reusable templates;
3. reusable layouts;
4. AI-generated content only when necessary.

This preserves:

* proposal quality;
* consistency;
* trust;
* branding.

---

## 4.5 Template-Driven Composition

DECKR should compose proposal shells rather than invent arbitrary designs.

The system should:

* clone reusable layouts;
* reuse source slides;
* inject generated text;
* preserve PowerPoint branding.

The platform should NOT attempt:

* arbitrary AI visual design;
* dynamic SmartArt generation;
* custom infographic generation.

---

## 4.6 Responsive by Default

The product is desktop-first but must remain responsive.

Mobile should support:

* searching;
* browsing;
* reviewing pursuits;
* previewing slides.

---

# 5. Product Goals

## Primary Goals

### Goal 1 — Reduce Proposal Preparation Time

Reduce time spent:

* searching for slides;
* building proposal shells;
* analyzing RFPs.

---

### Goal 2 — Operationalize Institutional Knowledge

Turn historical proposal content into reusable intelligence.

---

### Goal 3 — Improve Proposal Quality

Increase consistency through:

* reusable assets;
* proposal archetypes;
* branded templates.

---

### Goal 4 — Improve Proposal Assembly Efficiency

Generate proposal-ready PowerPoint shells.

---

### Goal 5 — Build a Continuous Proposal Knowledge Loop

Every completed proposal becomes future proposal intelligence.

---

# 6. Non-Goals (MVP)

The MVP will NOT include:

* enterprise SSO;
* SharePoint integration;
* multi-user collaboration;
* real-time editing;
* AI-generated diagrams;
* AI-generated SmartArt;
* autonomous proposal generation;
* PowerPoint add-in;
* advanced analytics;
* ranking systems;
* user feedback loops.

---

# 7. User Personas

## 7.1 Solution Studio User

### Responsibilities

* uploads proposal decks;
* searches slides;
* builds proposal collections;
* assembles proposals.

### Pain Points

* difficult slide retrieval;
* repetitive proposal work;
* manual RFP analysis.

---

## 7.2 Partner / Pursuit Lead

### Responsibilities

* initiates pursuits;
* uploads RFPs;
* reviews proposal shell.

### Pain Points

* inconsistent proposal quality;
* long turnaround time.

---

## 7.3 Admin

### Responsibilities

* manages uploads;
* approves assets;
* manages taxonomy.

MVP assumption:

* one person may play all roles.

---

# 8. UX Vision

## Product Experience

DECKR should feel like:

* Stripe;
* Linear;
* Intercom;
* Airtable;
* Figma;
* Vercel.

NOT:

* ChatGPT clone;
* AI playground;
* neon AI startup UI.

---

## UX Goals

### Professionalism

Enterprise-grade aesthetic.

### Speed

Fast search and retrieval.

### Clarity

Information-rich but organized.

### Trust

Stable, premium interface.

### Focus

Workspace-oriented UX.

---

# 9. Information Architecture

## Primary Navigation

* Home
* Catalog
* Search
* Pursuits
* Collections
* Uploads
* Governance
* Admin

---

## Homepage Layout

Homepage should NOT open to a chatbot.

Homepage should include:

* global search;
* recent pursuits;
* recent uploads;
* collections;
* quick actions;
* recent templates.

---

# 10. Core Workflows

## Workflow 1 — Upload & Catalog Proposal Deck

### User Actions

* Upload PPTX.

### System Actions

* store source deck;
* extract slides;
* generate thumbnails;
* extract notes/text;
* classify slides;
* generate metadata;
* assign taxonomy;
* create embeddings;
* index search.

### Outputs

Slides become searchable.

---

## Workflow 2 — Browse Catalog

### User Actions

Browse:

* Solution Studio taxonomy;
* proposal archetypes;
* source decks;
* asset types.

### System Features

* gallery views;
* metadata overlays;
* preview;
* filters.

---

## Workflow 3 — Search Slides

### Supported Search Types

* keyword search;
* semantic search;
* metadata filtering;
* similar slide search.

### Example Queries

* “Guidewire cloud roadmap”
* “pricing assumptions”
* “commercial lines governance”

---

## Workflow 4 — Build Collections

### User Actions

* add slides to basket;
* save collection;
* export collection.

### Outputs

PowerPoint export.

---

## Workflow 5 — Create Pursuit Workspace

### Inputs

* RFP package;
* supporting documents;
* amendments.

### Outputs

* pursuit brief;
* requirement extraction;
* timeline;
* assumptions;
* risks.

---

## Workflow 6 — Generate Clarification Questions

### Outputs

Questions around:

* scope;
* integrations;
* pricing;
* assumptions;
* dependencies.

---

## Workflow 7 — Generate Storyboard

### Outputs

* proposal outline;
* section structure;
* recommended slides;
* draft text.

---

## Workflow 8 — Generate Branded Proposal Shell

### System Actions

* clone reusable templates;
* reuse layouts;
* inject text;
* preserve branding;
* assemble PPTX.

### Outputs

Draft branded proposal shell.

---

## Workflow 9 — Handle Amendments

### Inputs

* revised RFP;
* addendum;
* Q&A.

### Outputs

* change detection;
* updated storyboard;
* impacted slide list.

---

# 11. Solution Studio Taxonomy

Initial taxonomy:

* Executive Summary
* Vision
* Business Capabilities
* Architecture
* Process
* Methodology
* Governance
* Resourcing
* Pricing
* Roadmaps
* Case Studies
* Guidewire Experience

---

# 12. Proposal Archetypes

Initial archetypes:

* Guidewire Cloud Migration
* Core Implementation
* Product Rationalization
* Operating Model
* Strategy Advisory
* Managed Services

---

# 13. Slide Editability Model

## High

Editable text/tables.

## Medium

Some grouped editable objects.

## Low

Manual edits likely.

## Static

Reuse only.

---

# 14. Functional Requirements

## Ingestion

* Upload PPTX/PDF/DOCX/XLSX
* Slide extraction
* Thumbnail generation
* Metadata generation

---

## Catalog

* Gallery browsing
* Preview mode
* Virtual folders
* Collections

---

## Search

* Semantic search
* Keyword search
* Similar slide search

---

## Pursuits

* Pursuit workspace
* RFP ingestion
* Amendment handling
* Storyboard generation

---

## PowerPoint

* Generate branded shell
* Preserve branding
* Preserve formatting
* Export PPTX

---

# 15. Governance

Statuses:

* Draft
* Approved
* Restricted
* Retired

---

# 16. Success Metrics

## Operational Metrics

* Time to retrieve slides
* Time to generate proposal shell
* Proposal reuse rate
* Search success rate

## Technical Metrics

* PPTX generation under 15 minutes
* Search response under 2 seconds
* Upload processing under 5 minutes

---

# 17. MVP Scope

## Included

* upload;
* extraction;
* catalog;
* semantic search;
* collections;
* RFP ingestion;
* clarification questions;
* storyboard generation;
* PPTX shell generation.

## Deferred

* SharePoint integration;
* enterprise auth;
* collaborative editing;
* AI-generated visuals;
* PowerPoint add-in.

---

# 18. Technical Recommendations

## Frontend

* Next.js
* TypeScript
* Tailwind CSS
* shadcn/ui

## Backend

* FastAPI

## Database

* PostgreSQL

## Vector Search

* pgvector

## PowerPoint

* python-pptx

---

# 19. Final Product Statement

DECKR is a premium enterprise SaaS proposal intelligence platform that operationalizes historical consulting proposal knowledge into reusable branded proposal generation workflows.
