# Phase 9 — mobile-first UI/UX refinement

Baseline: latest main **fe53f52**, including PR #3 / f0c8980 Discovery relevance and English-interface fixes. Branch: feature/phase-9-mobile-polish. Existing repository, Vercel project/domain, tokens, architecture, storage and provider configuration retained. No new AI features, suppliers, product data, models, services or dependencies.

## Presentation changes

- Home: concise caregiver/family positioning, one primary Start planning action, direct Resume My Plan, original clay hero, shared illustrated category cards, and a responsive three-step icon journey. AI discovery stays compact and opt-in.
- Catalogue/details: reusable EquipmentCard with truthful example labels, categories, available confirmed-dimension/model states and clear detail links. Existing filters, custom entries and import actions remain. Details use a soft illustration plate and compact physical specifications; unmatched equipment offers the actual import workflow rather than a false AR button.
- Discovery: selected category chips, compact English examples, grouped guided form and scannable result cards. Long explanations and additional considerations remain available in disclosures. Request construction, conflict handling, inference, server filtering and English response rules from PR #3 are unchanged.
- Shared layout: 16–20px phone padding, safe areas, active navigation pills, visible focus, 16px inputs, restrained borders and spacing. Warning text darkened within the existing warm semantic palette for contrast; main brand colours unchanged. No extra navigation items.
- 3D viewer: labelled rotation/zoom/reset toolbar and full-width AR action; original loading/error/preparation/fallback states remain. Everything before the viewer's render section is unchanged, including source handling, dimensions, scale, USDZ preparation and AR launch/event logic. No transformations/animations are added to the 3D stage.
- Space Check: numbered equipment, room, access and result sections; mobile allowance fields stack where purpose selectors would become narrow. Independent values, confirmation rules, original/rotated mapping, diagrams and explicit saving remain unchanged. Room analysis remains optional near measurement entry. Phase 8.1 AI/manual layout validation and fallback are retained.
- Comparison: Equipment A above B on phones, each full width and in matching order: image/name, physical size, footprint, doorway, selected allowances/required space, remaining extents, confirmation/limits and actions. Shared criteria, same-category restrictions, actual transport data and manual preference use the original calculation/store flow. A concise comparison summary follows the cards; wider screens use columns.
- My Plan: unresolved issues remain ahead of selected equipment, with per-item checklist disclosure/recorded progress, compact AI summary and stacked report/sharing actions on phones. Saved data and legacy checklist answers remain compatible. Empty plans keep a clear manual start path.
- Extraction/room insights: clearer disclosure framing, highlighted missing extracted fields, edited/source evidence retained, photo findings and preparation details progressively disclosed. Review never auto-confirms physical dimensions. Existing privacy consent and manual alternatives remain visible.
- Report: restrained screen framing; original A4 print stylesheet, deterministic content, explicit AI saving/staleness, copy and text download retained.

## Motion and accessibility

Short press/selection/focus feedback, card reveal, navigation transitions, accordion chevrons/content reveals and saved/progress feedback use the existing CSS approach (about 150–250ms). No animation library. Reduced-motion disables animations/transitions; no motion is applied to model-viewer containers. Touch controls stay at least 44px, viewer controls are at least 48px, and iOS input text is 16px to avoid automatic zoom. Safety statuses use icons/text, not colour alone. Measured contrast: teal on white 7.51:1, muted on Linen 5.37:1; the warning semantic token was darkened from its lower-contrast predecessor.

## Regression and verification

Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. Browser tests use the environment's Playwright/Chromium via RUANG_PLAYWRIGHT_MODULE and RUANG_TEST_BASE_URL. No browser dependency is added to application packages.

- `scripts/verify-phase9.mjs`: critical product stacking/full-width assertions at 320/375/390/414/430px; tablet/desktop columns; same shared calculation outputs, individual-room preservation, preference, collapsed-checklist editing/reload persistence, saved report and real A4 PDF export; all primary/contextual routes, 16px inputs, bottom navigation, missing-model import fallback, saved equipment and actual loaded viewer controls. Optional RUANG_TEST_ARTIFACT_DIR writes clearly synthetic screenshots/PDF.
- `scripts/verify-discovery.mjs`: English interface, conflicting room/category validation, structured constraints, wheelchair-only filtering, stale result clearing and synchronized English examples from PR #3.
- `scripts/verify-phase8.mjs`: all six AI workflows via intercepted test responses, explicit consent/review, independent physical confirmation, image processing/editing/dismissal, layout preview/apply, summary explicit save/staleness, loading/errors/manual alternatives and responsive routes.
- `scripts/verify-phase81.mjs`: partial/invalid layout filtering, deterministic manual fallback, original saved values retained, confirmed replacement cancellation/acceptance, original extraction evidence and summary placement.
- Existing GLB/viewer tests remain required for real uploaded-model validation, optimisation, distinct assets, dimensions, camera controls, model replacement, USDZ conversion and uniform scale.

No real AI Gateway/Hi3D requests are part of this phase's routine verification. Existing provider keys, limits, model IDs, live guards and mock configuration are unchanged. No physical-phone AR or clinical validation is claimed. iPhone Safari/Android hardware testing remains necessary, including the previously documented imported-model Quick Look issue. Actual licensed care models, supplier data and independently verified dimensions are still to be supplied by the team; no placeholders are presented as matching 3D assets.

Release checks and deployment outcome are recorded below after the final pass.

## Final local release results

ESLint passed without warnings, TypeScript passed, all **80 existing automated tests** passed and the production build passed. All-six AI, Phase 8.1 reliability, PR #3 Discovery and Phase 9 presentation browser suites passed. Responsive checks covered 320/375/390/414/430px, 768px and 1280px with no horizontal overflow or browser exceptions. The Phase 9 suite verified full-width vertical product stacking on phones and columns on larger screens, actual shared-scenario outputs, preference/manual checklist persistence, existing reports and form/input/navigation ergonomics. A synthetic preparation plan exported as three A4 pages; metadata and extracted content were inspected.

Distinct textured GLB imports, invalid-file rejection, real texture optimisation, dimensions, camera controls, drag/drop/replacement/removal, unsupported AR fallback and actual USDZ generation passed. iPhone-user-agent conversion checks passed original/adjusted dimensions, uniform 30cm preview normalization, material conversion copy, source lifetime and sample chair import with optimisation on/off; this is not physical iOS verification. Existing mock generation image validation/replacement, task states/reload resume, loaded sample result and locked live access passed. No live AI Gateway or Hi3D calls were made in Phase 9.

Review confirmed that `src/lib`, Discovery intent/contracts/validation/hooks, spatial calculation/store modules and import/texture logic are unchanged. The ModelViewer technical section before render is identical to baseline; only its visible toolbar markup/classes changed. PR #3 and all teammate commits remain in history. Production release is a normal history-preserving merge to the existing main/domain; latest SHA and Vercel outcome are included in the completion report.
