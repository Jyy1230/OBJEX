# Concise room analysis

The existing single “Understand your room with AI” panel now has a room selector,
one full-width teal photo upload action, a rounded preview with change/delete controls, and
one explicit external-processing consent checkbox. Existing image validation,
metadata removal and transient in-memory image handling are reused.

The room-only prompt requests one main finding, up to three checks, up to three
measurement locations, and one practical next step. It prioritises the selected
equipment and floor area rather than decorative details. The existing structured
response fields remain compatible. Existing safety/schema validation runs before
room-specific prose compaction, so truncation cannot hide an invented measurement
or safety guarantee. No retries or extra model requests have been introduced.

Results use seafoam/beige highlights and up to three compact observation bullets
under a single eye-icon “Furniture nearby” subheading, without repeated titles
or individual edit/delete controls. Nearby furniture findings take priority over
generic concerns when applying the three-item response limit. The accordion keeps
its original 15 px semibold title and existing accessibility scaling. Three
full-width, equal-height result buttons use a 12 px gap. Save & continue saves only explicitly
reviewed observation strings through the existing AI notes store, then closes the
panel and focuses the room measurement form. A storage failure keeps the review
open. Continue without saving preserves existing notes and measurements; collapsing
the optional panel leaves the manual measurement flow available.
Photos, inferred dimensions and fit results are never saved by this action.

Verification (no live AI calls):

- `node --conditions=react-server --import tsx --test tests/room-insights.test.ts tests/ai-reliability.test.ts`
- `node scripts/verify-room-analysis.mjs` against a running production build,
  with `RUANG_PLAYWRIGHT_MODULE` pointing to an existing Playwright module if
  necessary. The script intercepts the AI endpoint with a structured fixture.
- Browser checks cover invalid/valid uploads, upload-only controls,
  preview/change/delete, consent, concise analysis, review confirmation,
  save failure/recovery, saving/continuing and manual flow,
  photo privacy and preservation of unrelated notes and measurements. Layout is
  checked at 320/390/1280 px with A/A+/A++.

Live provider response quality requires a separate user check; no paid AI
session was simulated or requested.
