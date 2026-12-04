# Phase 10.2 — Guided mobile spatial planning

Continues the existing RUANG application and routes. The two reference boards guide hierarchy and spacing; none of their illustrative measurements become application defaults.

## Journey and persistence

`/space-fit?equipment=…&step=equipment|room|access|results` provides four focused stages. Results may additionally use `view=summary|insights|layouts`. Query states are validated against known values. The compact Discover/Visualise/Check/Prepare navigation remains, alongside one main local step indicator.

Equipment/room continue actions validate their own required fields. Advanced checking requires all four values and explicit review; old/unreviewed saved data still renders the engine's review/unknown states. Measurement source remains optional, preserving existing validation contracts. Physical confirmation is always separate from mesh/AR size.

The existing `ruang:fit-draft:v1:<id>` stores measurement drafts, including legacy string migration. Native Next.js-supported history changes preserve values and browser back/forward behaviour. Switching equipment keeps independent drafts. AI room photo/type state stays in memory while navigating the four stages; photos are never added to saved plans or drafts. A full page reload still discards the transient photo.

Check fit & save is explicit and uses the original engine. Previewing or confirming an orientation changes the draft and returns to Access; another explicit check/save is needed to update My Plan. Existing plan/AI keys, version migration and export/report data remain unchanged. Dirty comparisons use canonical values so key order/defaults do not create false unsaved warnings.

Doorway inputs now have a separate local draft (`ruang:doorway-draft:v1:<id>`), preserving unsaved editing when navigating back. The original measured transport width, actual configuration, extra width and confirmation rules remain. Changing configuration clears transport width/confirmation. A valid explicit save clears a user-marked N/A flag and leads to the saved planning summary.

## Visual presentation

- Equipment: selected category-appropriate thumbnail, schematic measurement directions, inline units, source and required physical confirmation.
- Room: matte isometric SVG measurement guide, clear width/depth inputs and optional photo-analysis entry. It is labelled schematic and is not a measured room layout or room scan.
- Access: Basic/Advanced controls, top-down category symbol, equipment-relative directions, compact allowance rows, all original purposes, review and original/rotated/automatic orientation. Small phones stack purpose controls instead of shrinking input text.
- Results: independent footprint/access statuses, proportional dynamic SVG with outer room/required dimension labels, legend, extent surplus/shortfalls, rotation and an explicit next action.
- Doorway: schematic opening guide and calculated available/required comparison bars. Required transport includes the entered extra allowance. Width fit is not a delivery guarantee.
- Summary: saved equipment/room/access/doorway cards with contextual Review actions and deterministic missing information, followed by optional AI consent.
- AI insights: genuine validated responses use a prominent key finding, up to three initial next steps, engine-owned comparisons and contextual actions. Further prose and calculated sources are expandable. No automatic consent or provider requests. A clearly labelled manual fallback remains.
- Layouts: stacked full-width original/rotated diagrams, real required sizes and shortfalls. AI commentary is distinguished from deterministic manual comparisons. Neither-fit/unknown states are explicit; apply requires confirmation and does not silently save.

The logo, palette, font and primary application navigation are preserved. Focus follows step headings; controls remain keyboard accessible, safe-area navigation remains unobstructed, and restrained feedback respects reduced motion. Changes are scoped to planning screens, shared field unit support and optional AI-panel subtitles/concise consent.

## AI and model boundaries

All six existing AI features retain the same Gateway service, schemas, model, validation, budget/rate controls, source guards and English-only prompts. No new provider, simulated runtime advice or automatic retries were introduced. Routine tests inject fixtures; no new live paid AI requests are needed for this UI release. Hi3D remains in mock mode.

No changes to GLB validation, geometry, texture optimisation, Blob lifecycle, 3D viewer controls, USDZ conversion or iOS/Android AR launch code. Functional 2D diagrams use the original engine, never generated room geometry. Physical supported-device AR and OS file-picker testing remain manual; desktop/iPhone-UA conversion tests cannot establish physical AR success.

## Verification

Run lint, typecheck, tests and build. `tests/workflow.test.ts` adds staged-validation, legacy-draft recovery, nonmutation, URL-state and original/rotated/doorway regression coverage. The existing numerical tests are retained.

`verify-phase102.mjs` checks required confirmation, stage back/reload, draft preservation, explicit saving, true independent statuses, doorway extras/configuration, opt-in AI calls, filtered unsupported prose, layout preview/cancel/apply/save, error/manual fallback and 320/375/390/414/430/768/1280px layouts with a fresh synthetic plan. Existing Phase 8/8.1/9/9.1 and Discovery scripts are adapted to the new visible navigation while retaining their original feature assertions. Import/USDZ regressions remain independent. Browser test fixtures are never imported by application code.
