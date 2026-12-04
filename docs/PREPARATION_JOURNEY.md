# My Plan and home care preparation redesign

Continues the existing app and saved-data contracts. Reference-board counts, products, measurements and statuses are illustrative; application values still come from `planningProgress`, `readiness`, `planningFacts` and the existing spatial/doorway engine.

## Focused views on existing routes

- `/my-plan`: sage overview, shared progress bar, a short issue preview across equipment, equipment/status/preference cards, deterministic Continue planning, AI/report entry points and retained export/legacy checklist controls.
- `/my-plan?view=issues`: all recorded issues grouped by equipment, with exact shortfalls and engine-owned resolution links.
- `/my-plan?view=equipment&equipment=…`: saved equipment detail, physical dimensions/confirmation, independent planning statuses, actual matching-model/import action, checklist progress, next action, comparison/resume/edit access and equipment notes/actions. Removal preserves saved measurements and clears only selection/preference.
- `/my-plan?view=checklist&equipment=…`: Handled/To do groups with unchanged automatic/manual/optional semantics. Only the original manual confirmations are editable checkboxes. Optional N/A can be set/restored; automatic steps link to validated input flows. AR remains optional and never contributes a required checklist step. Old `#preparation-…` links resolve to this view.
- `/my-plan?view=ai`: explicit consent and actual equipment preview; genuine validated AI results, first three suggestions, separate deterministic issue-resolution cards, full response/questions, calculated facts, explicit local save/removal, outdated history, regeneration/error/manual report paths. AI recommendations are not guessed into equipment links: contextual resolution cards are clearly labelled as recorded facts. The five other AI features and all backend contracts, controls and spending settings remain unchanged.
- `/report`: overview and shared progress, equipment summary cards, grouped expandable report details, confirmed observations and existing AI output. Complete original physical/source/supplier/floor/allowance/rotation/doorway/checklist/notes/preference/legacy information remains available.

## Shared components and persistence

`PreparationProgress` uses the existing handled/total counts for the plan or equipment. A handled check does not establish a successful fit or clinical suitability. `PreparationIssueRow`, `PlanEquipmentCard`, `PlanStatusSummary` and `ReportActions` keep presentation consistent. The new decorative house/clipboard clay illustration follows the brand palette and is not a model or measured space; approved equipment images are reused. Its optimised transparent WebP is 18.5 KB (384 × 278); provenance is recorded in public/images/README.md.

Existing `ruang:plan:v1`, AI, fit drafts and resume checkpoint keys remain compatible. Viewing, sorting, expanding or copying does not rewrite a plan. Checklists use the original preparation/optional fields and legacy fallbacks. Notes remain the existing user equipment notes. No new database, clinical criteria, model availability claims or paid calls.

## Report and privacy

The existing UTF-8 `.txt` download and clipboard fallback are retained, with saved user-confirmed observations also included. The UI distinguishes text download from browser Print / Save as PDF. Report details open for printing and restore their screen state afterward; print CSS hides navigation and controls while preserving complete saved content. No automatic PDF delivery, calibrated AR or physical-device verification is claimed.

AI consent defaults off. The exact existing request hook, validation, bounded public plan and confirmed-observation payload are retained. Generating never saves silently. Saved summaries are fingerprint-checked after plan/observation changes; historical advice is clearly outdated. Standard reporting works without AI or consent. Original photos are not exported or sent by the summary flow.

## Verification

`tests/preparation-navigation.test.ts` covers context-specific issue/checklist links, nonmutation and existing progress semantics even when spatial checks fail. `scripts/verify-preparation.mjs` checks zero/one/multiple/long-name equipment, grouped numeric issues, detail/checklist navigation, manual and optional persistence, legacy links, consent/loading/request/local-save/stale/error/manual-report states, complete PDF/text output and 320/375/390/430/768/1280px layouts. AI responses in tests are injected fixtures only.

Existing Phase 8/8.1/9/9.1/10.2/10.3 and progress scripts retain their assertions using the deliberate focused preparation routes. Run lint, TypeScript, tests and production build. GLB/optimisation/USDZ/AR source and calculation/store/readiness/report-data functions remain unchanged. Physical mobile file-picker, touch/keyboard and supported-device AR checks remain manual.

Release verification passed: ESLint without warnings, TypeScript, all 97 tests, production build, all ten new browser scenarios and the retained six AI/partial-response/Space Check/progress/comparison/report/viewer regressions. The synthetic two-equipment PDF contains complete collapsed source, allowance, confirmed-observation and saved AI sections; UTF-8 download and clipboard fallback passed. Tests used browser-injected AI responses, never live Gateway/Hi3D requests. Physical mobile touch/keyboard, native print dialogs and supported-device AR remain manual.
