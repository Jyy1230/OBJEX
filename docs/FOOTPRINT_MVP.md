# Final footprint MVP

The active check is Equipment → Room → Results. Valid numeric widths/lengths and an explicit Check action evaluate both supported rectangle positions. No measurement checkbox creates a claim of verification. Source information stays intact; manual dimension edits record user origin and clear any prior physical-confirmation flag. AI consent and destructive-reset confirmations remain.

`footprint.ts` adapts numeric eligibility to the unchanged legacy engine transiently, never persisting a fabricated confirmation. A `footprintCheck` signature records the four measured inputs only after an explicit check. My Plan/report results require that signature to match. Old advanced checks remain “Not checked yet” until explicitly recalculated. Historical allowances, orientation, doorway and checklist records remain stored; active reports/AI facts exclude their obsolete requirements.

Results remain session drafts until Save to My Plan. Comparison reads current session room dimensions where available, checks two distinct same-category products, and keeps comparison dimensions separate from individual saved checks. Selecting a preference changes preferred/selected IDs and the shared room only.

Five transparent WebP top-view images are generated offline by `scripts/render-top-views.mjs` from the existing matching v1/v2 GLBs, using a directly overhead orthographic camera. `top-views.json` records model extents. Images keep their own aspect ratio inside the authoritative measured boundary; significant differences are labelled approximate. Missing models use a labelled schematic. No additional interactive viewer is loaded by diagrams. Original GLB/USDZ bytes and viewer/AR code are unchanged.

All six existing AI entry points remain. Planning facts, schema fields, prompt scope and summary staleness now match footprint-only checks. No provider/model/budget/rate-control changes. Legacy doorway routes redirect to the active equipment check; old Access links/checkpoints map to Room.

Focused validation: `node --conditions=react-server --import tsx --test tests/workflow.test.ts tests/planning-controls.test.ts`; TypeScript and scoped ESLint; one production build. `scripts/verify-footprint-mvp.mjs` checks the three-step journey, result/save consistency, comparison and mobile layouts with all APIs blocked. No live AI, Hi3D or native AR tests are required for this UI scope. Physical AR behaviour has not been newly verified.

## UI cleanup

Equipment details use concise specifications and contextual uncertainty labels. Check has no duplicate AR card or source disclosure. Room analysis has one expandable panel. Comparison presentation formats area to two decimals, preserves signed per-axis space assessments, scrolls to results and uses one common-scale diagram pair/legend. Both preference buttons have equal emphasis. Only presentation helpers and markup change; measurement engines, session/save rules, assets and native launch handlers remain intact. Focused checks use tests/comparison-presentation.test.ts and scripts/verify-ui-cleanup.mjs, with APIs and 3D asset downloads blocked.

## Individual reporting and 2D preview

Reports require an explicitly selected saved ID (`/report?equipment=…`). Standard copy/download/print and AI summary requests use that one-item scope, excluding unrelated measurements, preferences, scenarios and observations. Per-item AI summaries retain independent fingerprints under the existing AI storage key; old bulk records remain stored but are not mixed into individual reports. Printing uses a product-named document title, which supplies the browser's suggested PDF name; summary downloads use a product-named text filename.

My Plan cards expose result/report/edit actions and a confirmed icon removal that changes only selected/preferred membership, retaining historical records. Rotate 90° is a temporary 2D preview: its diagram, displayed fit and AI context follow that orientation. The automatic result remains separately identified and the explicit save action saves the automatic check. Previewing alone never writes My Plan or modifies models. Overflow hatching is restricted to the footprint area outside the room.

Focused validation: tests/individual-reports.test.ts and scripts/verify-individual-planning.mjs. AI browser responses are injected test fixtures; no paid calls or native AR audits are required.
