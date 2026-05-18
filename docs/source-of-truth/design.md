# design.md — DECKR Design System & UX Guidelines v1.0

## Brand Vision
DECKR should feel like:
- a premium enterprise SaaS platform;
- a proposal operating system;
- a modern consulting workspace.

NOT:
- a chatbot;
- an AI playground;
- a consumer AI product.

## Product Feel
Target inspirations:
- Stripe
- Linear
- Intercom
- Figma
- Airtable
- Vercel

Core emotional goals:
- trust;
- speed;
- professionalism;
- clarity;
- precision.

## Design Principles
- Enterprise first
- AI embedded, not dominant
- Elegant minimalism
- Information-rich UX

## Color System
Preferred:
- neutral-first palette;
- muted enterprise tones;
- restrained accent colors.

Avoid:
- neon gradients;
- flashy AI colors.

## Typography
Preferred fonts:
- Inter
- Geist
- SF Pro fallback

## Layout Rules
Preferred:
- structured grids;
- subtle borders;
- clean spacing;
- restrained radius.

Avoid:
- excessive shadows;
- glassmorphism;
- floating AI widgets.

## Motion
Use Framer Motion subtly.

Allowed:
- fade transitions;
- hover transitions;
- panel animations.

Avoid:
- flashy animations;
- bouncing motion.

## Navigation
Preferred structure:
- Home
- Catalog
- Search
- Pursuits
- Collections
- Uploads
- Governance
- Admin

## Homepage
Homepage should NOT open to a chatbot.

Preferred:
- global search;
- recent pursuits;
- collections;
- recent uploads;
- quick actions.

## Core UX Surface
The Slide Gallery is the heart of DECKR.

The gallery should feel:
- premium;
- fast;
- visual;
- highly searchable.

## Admin Metadata UX
Admin metadata correction should feel like a structured enterprise data-management surface, not an AI prompt.

Preferred:
- tables and detail panels;
- inline form controls;
- clear save/cancel states;
- tag chips and controlled metadata fields;
- visible approval and editability status.

Avoid:
- chatbot correction flows;
- freeform prompt-first metadata editing;
- playful or noisy tag styling.

## Accessibility
Support:
- keyboard navigation;
- readable contrast;
- responsive scaling.

## Codex Guidance
All generated UI should feel:
- polished;
- premium;
- production-ready.

## Design System Token Adoption
The consolidated design-system source lives in `docs/source-of-truth/design-system/`.

Current implementation approach:
- use the warm eggshell, powder, chalk, gravel, and obsidian palette from the consolidated design tokens;
- keep DECKR's interface dense and operational rather than marketing-led;
- map raw design variables through stable app semantics such as background, surface, border, foreground, muted foreground, and accent;
- update shared UI primitives first so future design changes can be made centrally;
- keep Tailwind v3 for now and treat the Tailwind v4 `@theme` file as a reference until a deliberate Tailwind migration is planned.

DECKR-specific adaptation:
- headings may use the display font stack, but letter spacing remains `0`;
- status colors are allowed for governance states, but they must remain muted and tokenized;
- primary actions use restrained black/eggshell pill styling;
- cards and panels use hairline elevation, not heavy shadows.
