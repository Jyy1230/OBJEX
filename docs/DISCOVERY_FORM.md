# Situation-led equipment finder

The existing sparkle accordion is titled “What equipment do I need?”. One
natural-language description replaces the separate room, category and preference
fields. The three quick-start chips fill the description only; they neither
select categories nor submit. Consent, loading/error states and manual browsing
remain available. Existing catalogue filters are unchanged.

The request uses `text` plus `discoveryMode: "situation"`. No room, budget,
preference, saved-plan data or fabricated structured values are sent. The
situation-mode context provides all active predefined catalogue categories and
research, rather than pre-filtering candidates by keywords. The model reads
explicit room/budget/rental preferences from the original description; missing
preferences remain unspecified. Legacy structured clients retain their previous
intent matching and conflict checks.

The discovery-only system instructions and strict situation-generation schema
require a concise goal, up to three distinct category recommendations with up
to two brief bullets each, and one next step. Existing recommendation/confirm/
question arrays remain empty for compatibility. General response validation still
accepts legacy envelopes, which can be grouped into categories without product
invention. Both server and client constrain and deduplicate category results;
unknown/unavailable categories and empty cards are omitted. Safety validation,
server rate limits, budget controls and zero automatic retries remain intact.

Results use a seafoam goal, existing category illustrations, concise bullet
lists, filtered-catalogue Explore options links and a beige next step. Edit
description retains the text and resets consent for the next request. Empty or
invalid responses retain manual browsing; no filler categories are manufactured.
Comparison AI remains disabled. Other AI tools and product/model data are untouched.

Verification without live AI calls:

- `node --conditions=react-server --import tsx --test tests/discovery-intent.test.ts tests/discovery-finder.test.ts tests/ai-reliability.test.ts`
- `node scripts/verify-discovery.mjs` against the running production build,
  setting `RUANG_PLAYWRIGHT_MODULE` to an existing Playwright module if necessary.
- Browser fixtures exercise the supplied hospital-discharge description, category
  links and filters, product entry and a measured space check, retained editing,
  consent/loading, empty/invalid/service-error handling, and A/A+/A++ on mobile
  and desktop without overflow. AI endpoint responses are intercepted fixtures.

These tests verify the prompt/context contract and complete application journey.
Live model interpretation quality has not been represented as a paid test call.
