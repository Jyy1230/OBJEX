# RUANG development rules

## Authoritative scope
The current user request governs implementation. Phase 4 pivots the existing application into RUANG (wordmark `ruang.`, tagline “Make room for care.”), an AR home care readiness planner for Malaysian families and caregivers. The Phase 4 pasted request and supplied RUANG_Product_Brief.pdf are product/design references; they do not authorise paid calls or unrelated roadmap work. See docs/BRIEF_ALIGNMENT.md for the review. Preserve completed upload, generation and AR workflows.

## Requirements
- Continue Next.js App Router, TypeScript, Tailwind, Lucide and Google Model Viewer. No new application, accounts, payments, supplier APIs, automated scanning, collision detection or clinical recommendations. Phase 8 authorises six bounded user-triggered Vercel AI Gateway planning workflows with the existing Production secret, never Hi3D calls or purchased credits. Phase 7 permits transparent client-side spatial comparisons, independent user allowances, doorway width checks, custom equipment, readiness and local reports.
- Mobile-first, 3 primary links: Home, Equipment, My Plan. Contextual import, preview, fit and comparison routes.
- Use shared src/styles/tokens.css: Deep Teal #205D60, Seafoam #D5E7E3, Linen #F7F5EF, Ink #203B3D, Sand #D9C0A2, white surfaces, decorative Terracotta #BB7259 and Soft Peach #F1DDD2, Inter, 48px controls, visible focus and safe areas.
- Sample equipment is conceptual, with no invented verified dimensions, prices, availability or suppliers. The sample chair is a separate regression asset, never a substitute for uploaded equipment.
- User-entered centimetre measurements drive an indicative rectangle footprint check. Never equate this to clinical safety, access assessment or calibrated AR. Clearance applies on each side; compare original and 90° rectangle orientations without modifying 3D geometry. Require user confirmation of physical equipment dimensions; unknown or legacy-unconfirmed sizes remain visual-only.
- Keep a single GlbUpload and existing ModelViewer. Preserve geometry, texture optimisation, proportions and uniform pinch scaling. Local files use WebXR/Quick Look, never blob URLs in native Scene Viewer.
- Do not make live Hi3D requests or consume credits. Keep HI3D_MOCK_MODE=true; credentials server-only. Generation testing is retained at /tools/generation, away from the primary journey.
- Keep legacy OBJEX_LIVE_ACCESS_TOKEN, x-objex headers, task storage keys and Blob paths compatible.
- Git identity: Joan Yee <joanyee2003@gmail.com>. Phase 9.1 uses fix/phase-9-1-ai-journey from the latest main; preserve every teammate commit. The user authorises a normal main merge and production deployment only after required checks pass; never force push or rewrite history. Preserve teammate branches.
- Preserve existing repository visibility and deployment infrastructure. Do not create duplicate repositories/projects or buy domains/plans.

## Boundaries and security
- App Router pages compose features; reusable UI lives in components; feature definitions live in features; shared utilities in lib.
- Keep server components as the default. Add client boundaries only for browser interactions.
- Hi3D credentials must remain server-side, without NEXT_PUBLIC_ prefixes. Never log keys, commit secrets or forward them to the browser.
- .env.example contains empty placeholders only. Do not invent API endpoints or credential schemes.
- Hi3D calls belong in src/lib/generation behind the Node route handler; follow docs.hi3d.ai. Basic token exchange, Bearer task calls. Check HTTP and business codes; do not log provider bodies or credentials.
- Never automatically retry paid POSTs. Reserve an immutable private Blob lock before submission. Retain locks after uncertain failures; recover the original task manually. Do not use in-memory deduplication as a paid-generation safeguard.
- Only non-secret task capabilities may be saved in sessionStorage. Handle unavailable/malformed storage. Never store images, operator tokens or API credentials there.
- Load @google/model-viewer only on the client. Preserve loading/error/retry states, event-listener cleanup and the bundled sample licence. AR capability detection is not proof of a successful AR session; never simulate device verification.
- Actual dimensions come from users/sellers. Do not infer physical accuracy from a mesh or image. Future fit checks are indicative; AR scaling must be uniform.

- Generated artwork must be labelled illustrative/conceptual, never a verified supplier photograph or matching GLB. Keep optimised images local and preserve asset provenance.

- Phase 6 keeps equipment context in validated URLs and uses assets.ts for image/model availability; no care-model sample fallback. Keep decorative motion off 3D/AR containers and support reduced motion. Preserve plan/storage keys and the original fit engine. Phase 7 stores version 2 inside the same plan key, preserving legacy data and requiring explicit review of migrated allowances. Independent allowances are not medical standards; transport widths are never inferred.

## AI development rules
- Use the official AI SDK structured-output API with validated Zod schemas. Keep AI_GATEWAY_API_KEY and model configuration server-side. No OIDC, alternate-model or paid-provider fallback, tools or automatic retries. Respect the existing Gateway budget and never alter spending settings.
- AI is opt-in at each feature action. Display external processing/privacy notice, keep images transient, and send only the necessary validated context. No live calls in builds/tests; injected/browser mocks are test-only.
- Deterministic spatial/doorway/comparison functions remain authoritative. AI never applies orientations, changes allowances, verifies product dimensions or establishes clinical suitability. Source extraction requires editable review; applying reviewed values must leave physical confirmation false. Independent physical confirmation remains a separate action. Layout labels may contain supported orientation angles/option identifiers; geometric facts and diagrams come only from deterministic calculations. Invalid optional suggestions may be omitted, with a clearly labelled manual fallback.
- AI records use a separate local key; old plans remain compatible. Save observations/summaries only explicitly, exclude original photos, and mark summaries stale after source plan/confirmed-observation changes. Preserve manual report, copy/text export and A4 printing without AI.
- Same-origin validation, body/image limits, bounded tokens, cooldown/deduplication and instance limits are required. In-memory serverless controls are best effort, not durable distributed protection; document this and RUANG_AI_ENABLED kill switch. Do not add a paid limiter/database without user instruction.

## Phase 9 presentation rules
- Preserve PR #3 Discovery intent filtering, conflict handling and English-only interface; keep literal supplier/source information accurate. Phase 9.1 explicitly permits the bounded planning prompt/context and partial-validation fixes in docs/PHASE_9_1.md. Preserve rate/budget controls and deterministic calculation/storage contracts. Missing-information lists must be application-owned; AI prose cannot classify confirmed fields as missing.
- Phone comparison uses stacked full-width product cards; tablet/desktop may use columns. Do not squeeze products into narrow mobile columns. Reuse the same shared scenario and existing calculations.
- Use 16–20px mobile page padding, 16px form input text, 44–48px touch targets and safe-area spacing. Preserve essential privacy/verification notices, explicit consent/physical confirmation, manual alternatives and reduced motion.
- Viewer UI may change only surrounding markup/classes; preserve loading, geometry, source lifecycle, texture, scaling, USDZ/Quick Look/WebXR and all event/action handlers.

## Phase 10.2 planning rules
- Preserve the four local Equipment/Room/Access/Results stages, query-state validation and equipment-specific drafts. Keep the global journey compact rather than adding another large competing stepper.
- Continue/back/preview actions must not write My Plan. Check fit & save and doorway save are explicit. Layout apply requires confirmation, preserves all allowance values and returns to draft review before saving.
- Saved summaries use saved facts; dirty previews are labelled. Room photos stay transient/in memory, never in draft/plan storage. Do not infer measurements from the new schematic guides.
- Keep the original numerical engine, AI service contracts and GLB/AR processing authoritative. See docs/PHASE_10_2.md for new UI routes and regression checks.

## Phase 10.3 comparison rules
- Keep doorway input/results separate; results use saved facts and explicit N/A is never a pass. Preserve configuration/confirmation resets and transport-plus-extra calculations.
- Comparison views share one scenario without overwriting individual plans. Preserve draft selections, all allowance purposes, same-category duplicate prevention and independent unknown states. Preference changes only preferred/selected IDs.
- Use explicit `new=true` for comparison custom-creation links, preserving existing equipment editing. See docs/PHASE_10_3.md.

## Space Check progress
- Use the shared ProgressStepper only on Equipment/Room/Access/Results, not summary/AI/layout subviews or unrelated pages. Complete only the valid prefix before the current step; saved future inputs never imply completion.
- Normal Check starts at Equipment; explicit Resume uses equipment-specific checkpoints and validates prerequisites. Keep saved measurements, fit drafts, My Plan preparation progress and numerical/AI/model contracts unchanged.

## Preparation journey
- Use shared PreparationProgress with the unchanged readiness counts on My Plan, checklist and report; handled does not mean fit or clinical readiness. Automatic steps are not user-toggleable checkboxes.
- Keep focused My Plan views and legacy preparation anchors, exact issue-resolution links, explicit manual/N/A edits, local summary save/staleness and reporting without AI. All collapsed report data must remain printable/exportable. See docs/PREPARATION_JOURNEY.md.

## Real catalogue and fixed-scale AR
- Current request authorises catalogue AR logic changes beyond the older UI-only viewer rule. Known wc-001/wf-001/cc-001 assets use fixed scale; arbitrary imports retain their existing uncalibrated, uniformly scalable workflow. Camera zoom never changes model geometry.
- Central catalogue research is dated 4 December 2026. Preserve all uncertainties, price kinds and source links. Do not infer bed external height, frame overall height or transport width from platform/grip heights, model geometry, folded triplets or packaging.
- Keep legacy IDs separate and all saved data intact; supplier defaults never overwrite confirmed user values or auto-confirm them. Real discovery uses current IDs; do not silently remap generic records.
- Preserve original GLB bytes, audited metre-scale geometry and static USDZ equivalents. Verify hashes, geometry/floor/materials, MIME/ranges and native launch flags. Native AR and physical scale remain pending until tested on supported devices.
- Embedded research photos lack confirmed usage permission; deploy labelled model renders/category placeholders. See docs/REAL_CATALOGUE_AND_AR.md.

## Additional catalogue assets
- BED-003/004 use v2 rigidly aligned GLBs and static default-pose USDZs; originals and web animation tracks are preserved. Their overall model heights are distinct from supplier platform-height ranges. LEW-01/02 dimensions remain unknown; H-001 model processing is deferred until the owner resends the oversized file. Preserve existing six products, v1 assets, UI and saved/session logic.
- Add Patient Lifts / Hoists through existing category/schema/context paths only. Use focused new-product/asset checks and one production build; no paid providers or broad regression reruns. See docs/ADDITIONAL_CATALOGUE.md.

## Fresh planning sessions
- Current request supersedes persistent draft restoration: use page-lifetime in-memory drafts, never localStorage/sessionStorage for unsaved planning inputs. Reload and Start planning reset temporary state; client navigation retains current work, isolated by equipment.
- Saved My Plan and explicit AI records remain durable. Saved measurements/criteria restore only through explicit Resume/Edit intent (`resume=true`), never the first selected equipment fallback. Preserve supplier defaults and unchecked confirmation on fresh checks.
- Clean only named obsolete draft/checkpoint keys. Saved-plan reset requires confirmation; custom equipment and saved AI data are independently opt-in for deletion. See docs/FRESH_PLANNING_SESSIONS.md.

## Delivery checks
Use npm and preserve package-lock.json. Run npm test, npm run lint, npm run typecheck, and npm run build after meaningful changes. Test provider contracts using injected fixtures, with no real Hi3D or Blob calls. Run the app and smoke-check the primary and contextual routes. Report actual results and limitations. Do not add tests that only mirror static placeholders. Keep README in sync with the implemented phase.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Final footprint MVP (supersedes earlier planning UI rules)
- Active Space Check has Equipment/Room/Results only; no physical-confirmation checkbox, allowance form, transport task or manual orientation control. Retain legacy numerical utilities/records without showing obsolete requirements.
- Use footprint.ts for numeric eligibility and automatic two-position evaluation; never persist a fabricated `confirmed: true`. New checks record a four-dimension signature, and old/edited records need an explicit check. Sources and manual-vs-source provenance remain distinct.
- My Plan, comparison, AI facts and standard reports follow footprint-only scope. Preserve all six AI entry points, consent, fresh sessions, explicit save and destructive confirmation. Old routes/checkpoints resolve gracefully.
- Only added top-view thumbnails may be generated from models; never change GLB/USDZ or AR code for this request. Focused tests and one production build suffice; no paid API calls or broad asset/native-AR audit. See docs/FOOTPRINT_MVP.md.

## Individual reports and result previews
- Reports, summary exports and preparation AI requests require one explicitly selected saved equipment ID. Never send unrelated records or observations; retain per-ID fingerprints and legacy records without mixing bulk summaries into individual output.
- Rotate 90° is a temporary 2D preview with engine-owned status/dimensions and outside-only overflow. It must not persist preview orientation or change 3D/AR. The explicit save remains the automatic footprint check and is labelled accordingly when the preview differs.
- Saved-card removal confirms first and changes only selected/preferred membership; preserve other equipment and historical records. Keep AI consent and manual reports without AI.

## Simplified main navigation and independent AR
- Current navigation is Home / Equipment / AR / My Plan. No Discover, Visualise or Check secondary tabs. AR uses the existing `/import` page directly without equipment selection; contextual imports still accept equipment IDs.
- Catalogue custom creation uses the shared plan-add style for a compact + Add button on the right of the Equipment title. No catalogue-bottom import button or floating + action. Preserve standalone space-check selection, custom comparisons and saved equipment actions.
- Legacy Equipment tool URLs resolve gracefully. Reuse existing upload/viewer/AR and calculation paths; imported GLBs remain temporary and are never stored by saving equipment. Do not change model processing or imply physical AR verification.

## Equipment detail saving
- Detail-header stars toggle saved membership, never preference; confirm removal and preserve historical measurements/results. Save without a check uses catalogue physical/source dimensions only and never fabricates a check signature. No separate favourites store.
- My Plan labels every record without a current valid result Not checked, with Check if it fits and Not measured for missing room dimensions. Preserve explicit result saves, deduplication and per-equipment reports/AI.
- On catalogue details, show only Equipment size; hide model bounding-box and repeated calibration size rows through presentation props. Retain internal dimensions, model processing, calibration and native AR behaviour.

## Comparison entry and action simplification
- An explicit source product determines initial comparison category; incompatible draft selections cannot override it. Guard draft writes until the matching equipment context has loaded. Manual category changes remain supported within the task.
- No Choose Option A/B, Add custom equipment or Review My Plan controls on comparison. Preserve existing stored preferences/data; comparison no longer writes a preferred choice. Keep one clearly named AI comparison panel at the page bottom without the redundant outer disclosure; retain consent, provider controls and deterministic results.

## Complete model-backed catalogue (supersedes earlier asset availability notes)
- Active predefined catalogue contains 12 matched products. BED-002/WC-002/H-001 are retired but remain resolvable through findEquipment and saved records. selectableEquipment is the source for new choices; allEquipment also retains historical saved entries. No sample/clay product substitutes.
- v3 originals remain immutable. Derivatives preserve all geometry and animation buffer-view bytes; only MC-001 has a rigid grounding translation and five 8192px texture pairs have mobile 2048px copies. Existing v1/v2 assets are unchanged. Never re-scale the preconfigured new models again.
- Cane and plant overall physical footprints remain unknown. Plant listed pot dimensions are separate metadata and never auto-fill a fit check. These two catalogue AR previews are approximate and uniformly scalable; other configured catalogue assets retain fixed-scale policy without claiming device verification.
- Preserve Jessy's 2df7fc6 text-size controls, multi-select filter sheet, confirmations, focus handling and accessibility styling. Add categories/icons to the filter sheet, not a competing chip bar. No paid provider calls during asset processing/tests.
- See docs/COMPLETE_CATALOGUE.md for source mappings, offline preparation, baseline test limitations and physical-device AR tests.
