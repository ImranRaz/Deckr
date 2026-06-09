# Proposal Intelligence Platform — Partner Demo Talking Track

> Audience: Partners, Solution Studio Leadership  
> Tone: Storytelling + credibility. Show the problem, show the working product, hint at the vision.  
> Last updated: 2026-06-05

---

## Opening — The Problem (30 seconds)

- We have hundreds of proposal decks across the studio — Hartford, Aviva, HIG, Guidewire engagements — sitting in scattered SharePoint folders
- When a pursuit kicks off, teams spend hours digging through old decks looking for the right slide — the right architecture diagram, the right assumptions page, the right credentials slide
- There's no way to search at the *slide level* — you have to open each deck and scan through 40+ slides manually
- We're losing reusable IP every time someone rebuilds what already exists

---

## Live Demo — The Catalog (jump right in)

### Slide-Level Search & Discovery
- Every uploaded deck is decomposed into individual slides — each one searchable on its own
- **Free-form search** — type "cloud migration assumptions" and find the exact slides across all decks
- **Filter panel** — narrow by:
  - Client (Hartford, Aviva, HIG, etc.)
  - Industry / Domain / Platform
  - Proposal Archetype (Cloud Migration, Core Implementation, Operating Model)
  - **Solution Plan Layer** — this maps to our PDM pyramid (Vision → Capabilities → Architecture → Delivery Plan → Commercials → Assumptions)
- Every slide is categorized automatically during upload against this pyramid — so you can find "all credentials slides" or "all commercials slides" across every proposal we've ever done

### Individual Slide Actions
- Click any slide → see full detail, metadata, extracted text
- **Download individual slide** as its own PPTX — one click, instant

### Collections — Curating a Proposal Shell
- Select slides from *different decks* and add them to a collection
- Drag to reorder — build your proposal narrative
- Save the collection, come back to it later, share with your team
- **Two export options:**
  - "Export editable PPTX" — merges slides preserving their original design (works best when slides come from the same template)
  - "Export as New (branded)" — takes content from any mix of decks and rebases it onto our official PwC brand template. Consistent look regardless of source. *(briefly mention: there's a scaling challenge with complex graphics that we're iterating on, but text-heavy slides export cleanly)*

### Downloading Full Decks
- Can still download any full deck as-is from the catalog view — original fidelity preserved

---

## Behind the Scenes — How It Works (technical credibility)

### Intelligent Upload Pipeline
- Show the admin section briefly
- When a PPTX is uploaded, a Python parser:
  - Extracts every slide as an individual asset
  - Pulls all text content for search indexing
  - Generates visual thumbnails
  - **Auto-classifies** each slide into taxonomy categories, solution plan layers, and slide types using pattern matching and keyword analysis
- Metadata can be reviewed and corrected in the admin panel — but the system gets it right ~85% of the time out of the box

### AI Service — Plugged In But Not Active Yet
- The classification engine has a clean AI provider interface
- Currently running a deterministic local classifier (no API calls, no cost)
- When we plug in Claude or an enterprise LLM: same interface, zero code changes, but classification accuracy jumps significantly and we unlock slide *generation* — where AI creates new slides using our knowledge base as context

### Brand Template System
- Uploaded the official PwC brand template (.potx) with 72 layouts
- The "Export as New" feature uses this as the visual foundation
- Content comes from our library; presentation layer comes from the brand template — consistent output every time

---

## What's Unique — Technical Differentiators

- **Slide-level intelligence** — not deck-level. Every slide is a first-class searchable asset
- **Solution Plan Pyramid mapping** — automatic categorization against PwC's delivery methodology
- **Multi-deck composition** — mix slides from 5 different proposals into one branded output
- **Brand template rebase** — content transplant approach that separates content from visual design
- **AI-ready architecture** — provider abstraction means we flip a switch to go from local classifier to enterprise LLM
- **Full-stack custom build** — Next.js frontend, Python/FastAPI backend, real PPTX manipulation at the XML level (not a no-code tool, not a wrapper around PowerPoint)

---

## Future Roadmap (60 seconds)

- **Semantic search** — vector embeddings so you can search by *meaning*, not just keywords ("find slides about reducing technical debt" finds architecture modernization content)
- **AI-powered slide generation** — upload an RFP, system generates a first-draft proposal deck using our knowledge base as source material, delivered on our brand template
- **Hosting** — currently local; ready to deploy on AWS/Azure (PwC infra). Need: a container host, managed PostgreSQL, file storage (S3). ~$25/month
- **Knowledge assets** — not just slides; ingest documents, spreadsheets, reference data as searchable context for the AI layer
- **Team workflows** — pursuit workspaces, RFP brief extraction, storyboard generation

---

## The Ask

- Feedback on the direction
- Access to more proposal decks to build the library
- Guidance on hosting within PwC infrastructure (AWS/Azure access)
- Input on which pursuit teams would benefit most as early adopters
