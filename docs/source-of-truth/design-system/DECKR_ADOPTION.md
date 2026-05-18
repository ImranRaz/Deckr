# DECKR Design System Adoption Notes

The files in this directory are the consolidated design source for the DECKR UI.

## Source Files
- `DESIGN-2.md`: visual analysis, principles, component guidance, and usage rules.
- `tokens.json`: structured design token source.
- `variables.css`: raw CSS custom properties.
- `theme.css`: Tailwind v4 `@theme` reference.

## Implementation Decision
The app currently runs Tailwind CSS v3.4, so DECKR does not import `theme.css` directly. Instead, the web app uses a token bridge:

- `apps/web/styles/tokens.css` contains the raw design variables.
- `apps/web/styles/semantic.css` maps those variables into stable DECKR app semantics such as `--background`, `--surface`, `--border`, `--foreground`, and `--accent`.
- `apps/web/tailwind.config.ts` maps Tailwind utilities to those semantic variables.

This lets future visual changes happen primarily in the token and semantic layers rather than by editing every page.

## Adaptations For DECKR
- The design reference uses an editorial warm-neutral system. DECKR adapts that into an enterprise workbench: dense, quiet, catalog-first, and operational.
- Buttons use the black/eggshell pill language from the design reference.
- Cards use warm white surfaces, chalk borders, and hairline elevation.
- Status colors remain available for governance states, but they are muted and tokenized.
- The design reference includes negative heading tracking. DECKR keeps letter spacing at `0` to satisfy the app-level frontend rules.
- `Waldenburg` is referenced as a display font, but the font files are not currently included. The app maps display typography to `Waldenburg` with Inter/system fallbacks.

## Known Token Issue
`--color-cinder` appears as `#57534` in the provided design files, which is not a valid six-digit hex color. Do not use this token until the source value is corrected.
