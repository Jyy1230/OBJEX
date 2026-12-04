# Phase 8.1 — AI reliability and workflow fixes

Baseline main 3ec7636; branch fix/phase-8-ai-reliability. Keeps the existing model, key, budgets, repository, Vercel project/domain, manual tools, local keys and 3D/AR/optimisation/Hi3D code. No live Hi3D requests or new models.

## Root causes and fixes

The previous flow first validated the AI SDK/Zod structured object, then rejected any digit anywhere in the serialized layout/advice/report. A fully schema-valid `Option 1: Original (0°)` or `Option 2: Rotate by 90 degrees` therefore failed deterministically. This is reproduced in regression tests. The earlier user's actual raw failed production response was not retained, so that incident's exact content cannot be proven; schema errors and optional text issues could previously produce the same generic error.

Validation is now schema-aware in `features/ai/validation.ts` and shared by server/client. Layout envelopes and individual options validate separately, with strict supported orientation enums and no coordinate fields. Only option identifiers and the angle matching the option's orientation may contain digits. Invented physical dimensions/other numerical assertions, mismatched orientations, extra coordinates and unsupported guarantees remain blocked. Invalid optional options/limitations are omitted with an explanatory notice; an all-invalid result fails closed. A bounded JSON response from the SDK's structured-output error may be recovered only through these same validators, with no second provider call and no raw output logging. Advice/report may use supported orientation labels but never independently supplied measurements; room descriptions can count visible objects without inventing physical dimensions.

The original/rotated manual comparison remains available without consent, requests or AI success. It is labelled **Manual calculation — No AI output**. Every card's footprint/allowance status, required size, shortfalls and SVG are computed by the existing engine on actual inputs. Missing measurements yield no geometry or application action. Preview is transient; Apply requires confirmation and changes only current-form orientation. Saving remains explicit. AI cannot alter physical/floor/doorway inputs or access allowances.

Safe diagnostics distinguish schema, output validation, missing/invalid credentials, unavailable model, rate, credit, timeout and service failures. Client errors show these bounded codes, never raw provider details or private content. Existing request size/image validation, rate controls, deduplication, deadlines, no automatic retries and kill switch remain intact. Per-instance controls still are not a durable distributed spending guarantee.

## Extraction and physical confirmation

Extraction → editable review → apply to form → separate physical confirmation → explicit equipment save. The extraction-review checkbox now confirms review only; applying always sets physical `confirmed:false`. Replacing previously confirmed form inputs still requires explicit consent; cancelling preserves them, and saved data is untouched until Save. Edits to physical width/depth already invalidate confirmation. An unconfirmed entry may still be saved for later review; deterministic fit checks cannot treat it as confirmed.

`reviewedSpecifications` and review timestamp are optional metadata in existing measurements, preserving original scalar/units, normalized cm, evidence, ambiguity and missing values separately from applied physical inputs. Existing migration spreads/preserves these fields; no key/schema version is replaced. Notes retain source evidence and normalized values too. AI-extracted/user-reviewed does not become supplier-verified. No independent supplier verification state is invented.

## Practical advice and targeted workflow changes

Instructions prioritise remeasurement, computed orientations, actual supplier transport dimensions/configuration, appropriate compact alternatives, movable furniture and supplier/care-team discussion. Folding/disassembly must be supported by actual specifications; structural work and clinical allowance claims are not default advice. Guidance links only to existing measurement/orientation, doorway, comparison and My Plan routes.

Room analysis is discoverable before measurement inputs, with processing purpose, optional/manual path and disabled-state explanations. Image replacement clears the prior image before preprocessing so the old photo cannot be accidentally submitted. No original photo is persisted. Discovery adds concise EN/BM/Mandarin examples and empty-state guidance. All AI workflows explain consent/required-input/processing prerequisites. No full redesign.

My Plan order is heading → planning progress → unresolved issues → selected equipment → compact AI summary. Full summary is expandable. Explicit local save, outdated detection, copy/text download and normal A4 report remain available. The report retains full AI content. Summary instructions prioritise unresolved issues, de-duplicate findings, and separate confirmed facts from AI observations. No background regeneration.

## Verification

Automated provider tests use injected fixtures; browser scripts intercept AI only in test browsers. `scripts/verify-phase8.mjs` covers all six workflows and 320/375/390/414/430px plus tablet/desktop. `scripts/verify-phase81.mjs` adds partial layouts, rejected suggestions, failed-AI manual fallback, actual deterministic geometry, non-mutation, confirmed-value replacement cancellation/acceptance, separate physical confirmation, extraction evidence persistence and summary order. No production fixture/demo-success mode exists.

Synthetic regression: equipment 90×200cm, floor 180×280cm, selected allowances left/right 60cm and front/rear 20cm. Original footprint fits, allowances do not, required size 210×240cm, additional width 30cm. Confirmed 80cm doorway vs 90cm assembled transport width gives 10cm shortfall. All three AI contexts use server-recomputed facts. Native iPhone/Android AR is still a physical-device test; no AR fix/verification is claimed here.

Live Production smoke results and release SHA are recorded after deployment. Only a small bounded number of real requests is authorised, primarily one layout and one synthetic room-image analysis, with no repeated attempts merely to obtain success. Routine development/builds/tests do not use AI/Hi3D credits.

Local release checks passed: **74 tests** (65 retained and 9 new reliability regressions), lint, TypeScript and production build. Both browser scripts passed; the all-six workflow suite covered 320/375/390/414/430px and tablet/desktop, processing/error states, session reuse and saved-summary staleness. Targeted browser checks passed partial-option rejection, labelled manual fallback, no saved mutation, cancelled/accepted replacement and independent physical confirmation, retained extraction evidence and summary placement. A GLB browser regression also passed two distinct textured models, invalid uploads, actual optimisation, dimensions, rotation/zoom/reset, drag/drop/replacement/removal, actual USDZ export and unsupported-device AR fallback. These checks used no live AI/Hi3D calls and are not physical AR verification.
