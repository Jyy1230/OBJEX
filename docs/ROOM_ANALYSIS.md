# Concise room analysis

The existing single “Understand your room with AI” panel now has a room selector,
photo upload/camera actions, a rounded preview with change/delete controls, and
one explicit external-processing consent checkbox. Existing image validation,
metadata removal and transient in-memory image handling are reused.

The room-only prompt requests one main finding, up to three checks, up to three
measurement locations, and one practical next step. It prioritises the selected
equipment and floor area rather than decorative details. The existing structured
response fields remain compatible. Existing safety/schema validation runs before
room-specific prose compaction, so truncation cannot hide an invented measurement
or safety guarantee. No retries or extra model requests have been introduced.

Results use seafoam/beige highlights, titled icon rows and 44 px edit/delete
controls. Textareas appear only while editing and grow with their content.
Edits and removals reset review confirmation. Save & continue saves only explicitly
reviewed observation strings through the existing AI notes store, then closes the
panel and focuses the room measurement form. A storage failure keeps the review
open. Skip/continue without saving preserve existing notes and measurements.
Photos, inferred dimensions and fit results are never saved by this action.

Verification (no live AI calls):

- `node --conditions=react-server --import tsx --test tests/room-insights.test.ts tests/ai-reliability.test.ts`
- `node scripts/verify-room-analysis.mjs` against a running production build,
  with `RUANG_PLAYWRIGHT_MODULE` pointing to an existing Playwright module if
  necessary. The script intercepts the AI endpoint with a structured fixture.
- Browser checks cover invalid/valid uploads, camera-input configuration,
  preview/change/delete, consent, concise analysis, edit/remove/review reset,
  auto-growing editors, save failure/recovery, saving/continuing/skipping,
  photo privacy and preservation of unrelated notes and measurements. Layout is
  checked at 320/390/1280 px with A/A+/A++.

Camera hardware and live provider response quality require separate device/user
checks; neither was simulated as a successful real camera or paid AI session.
