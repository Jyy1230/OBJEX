# Phase 10.3 — Doorway and equipment comparison

Targeted presentation/workflow changes on the existing `/doorway` and `/compare` routes. Reference-board products and measurements are illustrative; no new catalogue products or numerical defaults were added.

## Doorway

The input screen retains per-equipment draft recovery, actual transport configuration, measured transport width, optional extra allowance and independent confirmation. Changing configuration clears width/confirmation. **Check & save** explicitly writes the existing plan and opens `?view=result`. Results always read saved facts, with independent incomplete/not-applicable states, calculated shortfalls, proportional straight-width segments, comparison bars and transport/extra metrics. Not applicable is an explicit action, never a passed check; a new valid save clears it. Detailed limitations remain accessible. No turning-route or safety assessment is claimed.

## Comparison

The same `/compare` route supports validated `view=criteria|results|details|preference` query views (default setup). Selections and draft criteria use a separate `ruang:comparison-draft:v1` key so back/reload and creating equipment preserve the setup. Saved shared criteria remain in the existing `plan.scenario`; saving them never overwrites individual equipment plans. Unsaved criteria are labelled as a draft.

Setup shows same-category option cards, one shared room summary and a compact missing-option state. Duplicate options are disabled and guarded in the change handler. Compare is disabled until two different same-category entries and valid shared criteria exist. Incomplete individual measurements remain visible as unknown results rather than fabricated fits. Saved selected options are prioritised initially. New custom entries become available on returning; comparison creation links use explicit `new=true` intent so an existing selected custom item is not reopened.

Criteria editing retains Basic/Advanced, all four allowances and purposes, explicit review, original/90-degree/automatic orientation and expandable shared doorway settings. New UI validation requires complete, reviewed advanced inputs and bounded optional doorway criteria. It does not change the engine or legacy saved-data handling.

Results stack full-width on mobile. Each option shows the physical footprint, independent footprint/access/doorway statuses and real shortfalls. Details retain height, sources/date/confirmation, actual transport configuration, doorway metrics, proportional floor diagram, orientation, required size, unused extents, missing information and calculation explanation. Preference saving is explicit, shows a confirmation strip and changes only preference/selected IDs. AI planning remains available via the existing consent-based component on results. No AI backend/provider changes or paid test requests.

## Validation

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

`tests/comparison-workflow.test.ts` covers shared validation, advanced review, bounds, extra allowances, numerical reference scenarios, missing states and nonmutation. `scripts/verify-phase103.mjs` uses synthetic local data to exercise doorway confirmation/config changes/N/A/save, independent statuses, same-category duplicate prevention, shared editing/reload, detail/preference persistence, custom creation/return and responsive 320/375/390/430/768/1280 layouts. Older Phase 9/9.1/10.2 scripts use the deliberate new navigation and save labels while retaining their functional assertions.

No GLB, model optimisation, USDZ, AR, measurement engine, plan storage contract or AI service code changed. Actual iOS/Android AR, OS file pickers and mobile keyboard interactions still require supported physical devices; automated desktop or iPhone-UA tests cannot establish physical AR success.

Release checks passed: ESLint with no warnings, TypeScript, all 94 tests and production build; production-build browser checks for Phase 10.3, Phase 10.2, Phase 9/9.1, all six mocked AI workflows and partial-response/manual fallback. Real local GLB/texture/controls/replacement and USDZ/unlit/uniform-scale/sample-chair regressions passed with zero Hi3D calls. Screenshots and machine-readable browser results are test artifacts outside application source. Live paid AI and physical-device AR were not re-tested.
