# Phase 7 — Home Care Spatial Intelligence and Readiness Planning

Built from main 6adcdcb on feature/ruang-spatial-intelligence. The user authorises a tested normal merge and deployment to the existing domain. No new repository/project, paid API, authentication, database, room scan, model generation or model integration.

## Planning calculations

- Basic: confirmed physical equipment width/depth against the available floor rectangle; both orientations can be compared or one selected.
- Advanced: required width = physical width + left + right; required depth = physical depth + front + rear. Each of the four values, including zero, must be entered and reviewed. These are user choices, never clinical/legal defaults.
- Sides are equipment-relative at 0°. Clockwise 90° maps original front → left, rear → right, right → front and left → rear. Values and purpose labels rotate together. Required bounds and unused extents are calculated in the displayed orientation.
- Footprint and allowance results remain separate. Unconfirmed/missing physical inputs do not issue a fit result. Incomplete allowances are labelled provisional/review required. Diagrams derive from actual inputs; symbols are schematic. Overflow is visible, and unused width/depth are total extents, not guaranteed per-side clearance.
- Doorway: required width = actual transport width + optional extra; remaining = clear opening − required. Outcomes: Width fits / No spare width / Width does not fit / Measurements required. Transport configuration and width must be explicitly provided/confirmed. No automatic folding/disassembly assumptions or complete delivery-route guarantee.
- Comparison uses one shared floor/allowance/orientation scenario. Only same-category confirmed equipment can receive definitive spatial insights. Other is too broad for automatic ranking. Ties remain ties; smaller is not automatically better. Doorways rank only under comparable confirmed criteria; explicitly requested shared doorway criteria require both transport widths. Preference remains manual.

## Custom equipment and persistence

Custom equipment uses stable user-UUID IDs separate from catalogue IDs. Name/category, physical measurements/source/confirmation, supplier, notes and optional reference thumbnail are local only. Create, edit and deletion are supported; destructive custom deletion requires confirmation. A 3D file is never required for planning. Context follows catalogue/custom detail, optional model import, space, doorway, comparison, My Plan and report.

The existing `ruang:plan:v1` storage key is retained, with schema version 2 inside the value. Migration preserves selected IDs, physical values, preference, earlier checklist answers and unknown metadata. Legacy general allowances are copied to four sides and flagged for review. Legacy `custom` remains readable. Earlier global manual answers remain visible and feed delivery/care-team defaults until per-item confirmations override them. No task-capability keys or credentials change.

Optional reference images are decoded locally, limited to 5MB/16MP input, reduced to 320px JPEG and capped at 120,000 data-URL characters (under 90KB encoded payload). SVG/script URLs are rejected. Total plan serialisation is capped at 2MB before writing, and quota failures retain current form state with an actionable warning. No large images or GLBs enter localStorage.

## Dashboard and report

Planning progress separates automatic saved-input steps, manual delivery/care-team confirmations, and optional N/A states. AR is not required. N/A does not mean a check passed. Spatial problems remain review states, not safety scores. Legacy checklist answers are retained separately rather than substituted for confirmed measurements.

/report reads the saved local plan only, with Malaysia-time creation date, physical/source data, reference or conceptual images, actual spatial/doorway diagrams and results, allowance purposes/values, preferred option, notes, checklist and remaining actions. Shared comparison criteria are labelled separately from individual saved room checks. It has a branded A4 print stylesheet and browser Print / Save as PDF. No PDF library or service is added; direct automatic PDF downloads are intentionally not claimed. Existing Copy summary and text download remain available and include Phase 7 data.

Required report limitation: “This report supports home care equipment planning. It is not a clinical safety, accessibility or delivery-route assessment.” No personal/planning data is automatically sent to third parties.

## Existing functionality and next model phase

The original fit engine remains available and is reused for basic footprint checks. GLB validation, texture optimisation, 3D controls, USDZ preparation, iOS Quick Look, WebXR, uniform scaling, source lifecycle and guarded Hi3D backend are unchanged. Model metadata supports equipment ID, GLB, optional USDZ, thumbnail, generation/source/attribution, dimension source, verification and preparation status; all four care models remain explicitly not provided. Only the licensed Sheen Chair is bundled, and never substitutes for care equipment.

Next: obtain the team's licensed care-equipment GLB/optional USDZ files, attribution/source information and confirmed physical dimensions; inspect/optimise/calibrate and physically test before marking prepared or available. Imported GLB files remain transient browser assets. Physical iPhone/Android AR regression is still needed, including the known blank imported Quick Look issue; no native AR fix or clinical validation is claimed.

## Verification

- ESLint, TypeScript and production build passed. All 50 automated tests passed (35 retained regressions and 15 new spatial/store/readiness/report tests).
- Chromium production-server workflows passed: custom create/edit/reload/delete confirmation, local reference image processing, equipment context, independent allowances/rotation, doorway inputs/optional states, shared comparison criteria/manual preference, readiness and accurate saved reports. Simulated browser quota failure retained the prior saved plan and current form inputs; retry succeeded.
- New and existing routes were checked at 375, 390, 430, 768, 1280 and 1440px without horizontal overflow or browser exceptions. Browser A4 PDF export produced a readable five-page fixture plan; extracted text and rendered output were inspected for report content and clipping. Fixtures are test data, not clinical examples.
- Existing regressions passed with two distinct textured GLBs, invalid file rejection, drag/drop and replacement/removal, actual texture optimisation, bounding-box dimensions, rotation/zoom/reset, desktop AR fallback and actual USDZ output. Tiny unlit geometry was uniformly normalised to 30cm and its transform verified in USDZ; the exact sample chair imported with optimisation on/off retained its geometry. iPhone user-agent conversion testing is not physical Quick Look verification.
- Existing image preview/replacement, mock queued/generating/completed states, reload resume, actual mock GLB viewer and server live-mode denial passed. No live Hi3D/provider requests or credits were used.

Production release is tracked by the Phase 7 commit on main and its Vercel deployment status. Physical supported iPhone/Android AR checks remain manual.
