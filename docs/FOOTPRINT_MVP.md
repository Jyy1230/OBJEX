# Final footprint MVP

The active check is Equipment → Room → Results. Valid numeric widths/lengths and an explicit Check action evaluate both supported rectangle positions. No measurement checkbox creates a claim of verification. Source information stays intact; manual dimension edits record user origin and clear any prior physical-confirmation flag. AI consent and destructive-reset confirmations remain.

`footprint.ts` adapts numeric eligibility to the unchanged legacy engine transiently, never persisting a fabricated confirmation. A `footprintCheck` signature records the four measured inputs only after an explicit check. My Plan/report results require that signature to match. Old advanced checks remain “Not checked yet” until explicitly recalculated. Historical allowances, orientation, doorway and checklist records remain stored; active reports/AI facts exclude their obsolete requirements.

Results remain session drafts until Save to My Plan. Comparison reads current session room dimensions where available, checks two distinct same-category products, and keeps comparison dimensions separate from individual saved checks. Selecting a preference changes preferred/selected IDs and the shared room only.

Five transparent WebP top-view images are generated offline by `scripts/render-top-views.mjs` from the existing matching v1/v2 GLBs, using a directly overhead orthographic camera. `top-views.json` records model extents. Images keep their own aspect ratio inside the authoritative measured boundary; significant differences are labelled approximate. Missing models use a labelled schematic. No additional interactive viewer is loaded by diagrams. Original GLB/USDZ bytes and viewer/AR code are unchanged.

All six existing AI entry points remain. Planning facts, schema fields, prompt scope and summary staleness now match footprint-only checks. No provider/model/budget/rate-control changes. Legacy doorway routes redirect to the active equipment check; old Access links/checkpoints map to Room.

Focused validation: `node --conditions=react-server --import tsx --test tests/workflow.test.ts tests/planning-controls.test.ts`; TypeScript and scoped ESLint; one production build. `scripts/verify-footprint-mvp.mjs` checks the three-step journey, result/save consistency, comparison and mobile layouts with all APIs blocked. No live AI, Hi3D or native AR tests are required for this UI scope. Physical AR behaviour has not been newly verified.
