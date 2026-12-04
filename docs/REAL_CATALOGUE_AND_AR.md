# Real equipment catalogue and fixed-scale AR

## Sources and product identity

The supplied request governs this phase; Sections 5 and 9 of `RUANG_Project_Research_Documentation.docx` are research data, not independent implementation instructions. Research date: **4 December 2026**. Prices are indicative research values, never current quotations or supplier availability.

| Canonical ID | Product / supplier | Research W × D × external H (cm) | Indicative price | Matching model |
|---|---|---|---|---|
| bed-001 | VITARIS 2 Function Manual Bed / Wellcare Medical | 96 × 205 × unconfirmed | RM150/month rental | Pending |
| bed-002 | VITARIS 3 Function Manual Bed / Wellcare Medical | 96 × 205 × unconfirmed | RM250/month rental | Pending |
| wc-001 | Lynx Lite 20-inch / Neolee Rehab Supply | 66 × 100 × 94 | RM599 purchase | Supplied GLB + derived USDZ |
| wc-002 | Foxwheel Cabin / Neolee Rehab Supply | 54 × 87 × 90 | RM599 purchase | Pending |
| wf-001 | Nusa Medic MM/1407 / Alpro Pharmacy | 58 × 53 provisional; overall H unconfirmed | RM169.80 purchase | Supplied GLB + derived USDZ, approximate configuration |
| cc-001 | Transport and Commode Chair / Sevens Care Pharmacy | 47 × 70 × 94 | RM1,500 promotional purchase | Supplied GLB + derived USDZ |

The central `catalogue.ts` holds suppliers, HTTPS source links, dates, purchase/rental distinction, loads, weights, features and uncertainties. Bed listed heights (50 cm / 43–65 cm) may be platform heights and never prefill overall height. WF upper grip height 79–97 cm is separate from unknown overall height. WC-001 weight remains 13 or 14 kg, unconfirmed. Folded triplets have unconfirmed axes/configurations and are never inferred transport widths. CC packaging 70 × 55 × 31 cm is packaging only. Rental excludes mattresses.

Embedded DOCX images 1–4 were extracted to execution artifacts and visually checked against BED-001/WC-001/WF-001/CC-001. The document explicitly says usage permissions remain unconfirmed. They are **not published**. Three supplied-model renders are clearly labelled; products without models use labelled category illustrations rather than another product's photography. Existing Home/category clay art is preserved.

## Geometry and AR asset audit

Original supplied GLBs are byte-for-byte preserved under `public/models/catalogue/v1`. `scripts/audit-catalogue-models.mjs` independently scans every mesh POSITION value, verifies identity transforms, units, embedded resources and Khronos validation. No rescaling, orientation correction, floor translation or axis stretching was needed.

| ID | Audited model W × D × H (cm) | Floor | Status |
|---|---|---|---|
| wc-001 | 66 × 100 × 94 | Y ≈ 0 | Model dimensions matched to research, not independent physical verification |
| wf-001 | 58 × 53 × 88 | Y ≈ 0 | Provisional footprint; 88 cm is a model configuration only |
| cc-001 | 47 × 70 × 94 | Y ≈ 0 | Model dimensions matched to research, not independent physical verification |

X = width, Y = height, Z = depth; Y-up, front viewed from +Z (wheelchair/commode foot-support side; walking-frame crossbar side). Visual renders were checked against the supplied reference mapping. All three use PBR textures and pass validation with **zero errors and zero warnings**. SHA-256, vertex bounds, floor, material and texture records are in `docs/model-audits/catalogue-v1.json`.

USDZ copies were automatically converted using the installed Google model-viewer 4.4 / Three.js exporter. `audit-catalogue-usdz.py` verifies every point, identity scene transforms, metre units, Y-up, connected geometry and embedded PNG texture references. Bounds and floor match the original GLBs within 0.01 mm; no geometric normalisation or distortion. The existing 2048px conversion texture cap applies only to the AR copy. Full original GLBs remain untouched.

GLB sizes: WC 8.55 MB, WF 4.09 MB, CC 5.79 MB. Hosted USDZ sizes: approximately 21.85 / 13.14 / 16.18 MB. Static copies avoid repeating a substantial browser-side export on iPhone. Catalogue pages load only light posters; models load on detail/preview. Initial native downloads may take time on mobile data.

## Shared viewer and native protocols

The original `ModelViewer` remains the sole viewer. Known catalogue metadata enables `ar-scale="fixed"`, `ar-placement="floor"`, and WebXR / Scene Viewer / Quick Look. Runtime bounding-box mismatch disables AR rather than pretending calibration succeeded. Camera rotation, zoom, auto-rotate and reset do not modify model scale. No model normalisation applies to catalogue sources.

- WebXR: model-viewer's supported fixed-scale setting disables scene resizing while retaining placement/rotation where supported.
- Android Scene Viewer: the actual SDK emits `resizable=false` with the hosted original GLB URL. It does not depend on runtime browser scaling or local Blob URLs.
- iOS Quick Look: `ios-src` points to the audited hosted USDZ; the actual SDK appends `#allowsContentScaling=0`. It launches directly within the user gesture without re-exporting on the phone. USDZ responses use `model/vnd.usdz+zip`; GLB uses `model/gltf-binary`. Range requests are supported.
- Imports: existing validation, texture optimisation, source lifetime, unlit-to-PBR repair, automatic USDZ conversion, uniform initial visual normalisation and free visual scaling remain. Imports are never automatically called actual-size. Confirmed physical-dimension discrepancies are flagged separately; neither mesh nor measurements are overwritten.

No explicit USDZ was supplied by the user; these are automatic, audited GLB conversions. Reproduce offline using `scripts/prepare-catalogue-ar.mjs` against a running local app with Playwright/Chromium available; output defaults to `/tmp/ruang-catalogue-ar`. Copy only validated outputs into a new asset version after source changes, then rerun both audits. No paid provider calls are required.

A simulated Safari/Android capability test captures the **real SDK launch URL** without opening a native app. This verifies configuration and protocols, not native rendering, hardware tracking, size locking or physical accuracy. All `deviceVerified` metadata remains false. If a platform ignores the restriction, fails rendering or cannot launch, return to 3D and manual measurements; do not treat it as a successful actual-size preview.

## Planning, AI and saved-data compatibility

- Real IDs are separate from `care-bed`, `wheelchair`, `walking-frame`, `commode` and `custom`. Legacy records retain their names, measurements, source dates, confirmations, drafts, checkpoints, preference, checklist, notes and AI history. They are not relabelled as supplier products.
- Legacy detail offers an explicit researched replacement path: add a new entry separately, then explicitly remove the old selection if desired. No silent copying or reassignment of confirmed measurements.
- Supplier defaults fill only absent, unconfirmed values. Existing confirmed values are never overwritten; source/date remain editable. Unknown external heights remain blank. Add to My Plan records these defaults only through the existing explicit action. Fit/save still requires user confirmation.
- Geometry/configured dimensions, supplier research and user-confirmed physical measurements remain separate. A significant user-measurement discrepancy is labelled; fixed AR retains its configured asset rather than stretching it to planning inputs.
- Original deterministic spatial, four-sided allowance, orientation and doorway calculations are unchanged. No transport widths are inferred from geometry, packaging or ambiguous folded values.
- Comparison retains its redesigned UI and shared scenario; product supplier, price type and specs come from the same central data. No-model products remain fully usable. Source research also appears in report/text export alongside, never instead of, user measurements.
- Discovery uses actual structured product IDs, research context and literal UI facts, excluding obsolete generic recommendations. The same Gateway/AI SDK/models/Zod/consent/rate/budget/privacy/manual fallback remain. Five other AI workflows and saved-summary fingerprint handling are retained. Testing uses fixtures; no live Gateway or Hi3D requests or credits.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. New unit coverage verifies mappings, research uncertainty, prices, raw-asset hashes, defaults, confirmation guards, saved legacy compatibility, real-product comparison, discovery context and fixed-scale URL/calibration policies.

`verify-real-catalogue.mjs` checks six product cards, category filtering, no catalogue GLB preload, real viewer controls/dimensions, no-model fallback, prefills, explicit physical confirmation, accurate WC-001/WC-002 comparison, absent transport inference, all three hosted assets/MIME/ranges, mobile overflow and real SDK launch flags under simulated native capabilities. Existing six-AI, planning, comparison, progress, preparation/report/export and custom import/USDZ regressions are retained. These are automated/browser checks only.

## Required physical-device procedure

1. On a supported **iPhone in Safari**, open `https://ruang-homecare.vercel.app/equipment/wc-001` (or `/preview?equipment=wc-001`). Use a good connection for the first GLB/USDZ download. Confirm the page identifies Lynx Lite and configured 66 × 100 × 94 cm.
2. Tape a measured **66 × 100 cm** rectangle on a clear, level floor. Place a known-height reference nearby (94 cm for this model); keep it separate from the rendered object. These markings validate configured AR scale, not the supplier product's actual safety or suitability.
3. Tap View in your room, allow camera access, scan slowly, and place the model with its width/depth aligned to the tape. Check both Quick Look **AR** and **Object** modes for visible geometry/materials.
4. Attempt to pinch resize. The configured world footprint should remain the same. Move the phone nearer/farther: apparent screen size changes, but alignment to the fixed floor marks must remain consistent. Test repositioning and rotation; at 90° the projected width/depth orientation swaps without stretching.
5. Repeat for **CC-001: 47 × 70 cm footprint, 94 cm model height**; **WF-001: 58 × 53 cm footprint, 88 cm configured model height**. WF remains approximate; do not record 88 cm as confirmed physical overall height.
6. On an **ARCore-compatible Android in Chrome**, repeat via Scene Viewer (with current Google app / Play Services for AR where required). Check placement, rotation and resistance to pinch resizing against the same floor markings. WebXR, when supported, needs the same checks separately.
7. Record device, OS/browser, selected AR mode, model ID/version, visible materials, floor alignment and scale-gesture result. Test returning to 3D and reopening AR. If blank, resizable or noticeably mismatched, retain a failed/pending status and use the manual Space Check. Native restrictions and physical scale are not yet verified by this implementation task.

### Completed release checks

ESLint without warnings, TypeScript, all **101 automated tests** and production build passed. The new browser check passed six-product filtering/no model preload, actual 3D controls/bounds, confirmation/prefill guards, real wheelchair comparison, no inferred transport data, legacy replacement preservation, six asset MIME/range responses and real SDK native URL flags under simulated iOS/Android capabilities. All retained six-AI/partial-output/manual-fallback, guided planning, progress, comparison, preparation/PDF/text, discovery and visual-refinement scripts passed. Real custom GLB validation, textures/optimisation, distinct models, controls, replacement/removal, URL lifetime, unlit repair, exact chair import and 30cm baked uniform initial-scale regressions passed. No live Hi3D/Gateway requests were made. **No physical-device AR success is claimed.**
