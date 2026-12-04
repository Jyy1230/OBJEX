# Phase 8 — AI-assisted home care planning

Phase 8.1 supersedes the original blanket numeric validation and extraction-confirmation behaviour below. See [reliability fixes and verification](PHASE_8_1.md).

Continues Phase 7 main 163fdc3 on feature/phase-8-ai-integration. Uses the existing repository, Vercel project and production domain. No Hi3D calls, new models, paid providers/plans, database, authentication, scanning or room reconstruction.

## Features and routes

- Home and Equipment: **Not sure where to start? Find equipment with AI** opens a guided form for needs, activities, room, purchase/rental intent and optional RM budget. Outputs link to IDs from the actual current catalogue/custom entries, with illustrations, planning considerations and supplier/care-team questions. No product, price or clinical recommendation is invented.
- Custom equipment (Add or Edit): **Extract specifications with AI** accepts pasted text and/or an image/screenshot. Review shows original values/units/evidence, unambiguous external dimensions converted deterministically to cm, missing/ambiguous values, brand/model, supplier and explicitly printed price/rental text. Ranges, seat, mattress and package sizes cannot silently become overall dimensions. The editable review requires explicit physical confirmation. Applying changes fills the form only; existing confirmed form values require overwrite confirmation. Saving equipment persists the reviewed fields/source evidence in notes. Optional extracted transport width is saved unconfirmed and does not overwrite a confirmed doorway configuration.
- Space Check: **Understand your room** accepts camera/uploaded photos, room type and selected equipment. Findings can be edited/dismissed, then explicitly confirmed and saved locally without the photo. No actual dimensions, coordinates or calibrated obstacle locations are inferred.
- Space Check: **AI Planning Insights → Suggest layout alternatives** returns up to three options. Supported orientations reuse SpatialDiagram and safePlanning on current physical/floor/allowance values. Qualitative alternatives show no invented geometry. Preview does not save; Apply requires confirmation, changes only orientation in the current form, and the existing Save action persists it. Allowances are never reduced.
- Space Check, Doorway, Compare: **Explain planning results** supplies server-recomputed deterministic facts and shared comparison criteria. Numeric results remain separate from AI prose. Invalid or incomplete inputs stay missing, never replaced with inferred sizes. Generated numeric assertions and explicit safety/fit guarantees are rejected.
- My Plan and report: **Generate AI Summary** uses the saved plan and only user-confirmed room observations. The seven structured sections supplement existing tables/diagrams/checklist, copy/text download and A4 Print/Save as PDF. Save locally is explicit; changed source inputs mark it OUTDATED without regeneration. Old saved summaries remain marked outdated in copied/downloaded text. No direct automatic PDF download is claimed.

All endpoints use POST `/api/ai/{action}`: discover-equipment, extract-specifications, analyse-room, recommend-layout, spatial-advice, summarise-report. One App Router dynamic route delegates to `src/lib/ai/service.ts`. Shared Zod input/output contracts and deterministic conversions are in `src/features/ai/contracts.ts`; server context recomputes facts using the existing engine/readiness modules. Client components are integrated contextually; primary navigation stays Home / Equipment / My Plan.

## SDK, model and official sources

Installed AI SDK **7.1.0**, Zod **4.6.7**, existing Next.js **16.5.0**. Uses `createGateway`, `generateText` and `Output.object` with Zod validation. No extra agent/orchestration framework.

Default text and vision: **google/gemini-2.5-flash-lite**. The official Gateway model API lists text/image/PDF input, vision and structured-output support, SDK v4 specification support, and rates of $0.10 per million input tokens / $0.40 per million output tokens at review time. The official model catalogue includes `availableToFreeTier: true` for this exact ID. Availability and budget are account-dependent and may change; these checks do not prove remaining account credit. No automatic switch to another model is configured.

Reviewed 4 December 2026 (Malaysia):
- https://vercel.com/docs/ai-gateway
- https://vercel.com/docs/ai-gateway/authentication-and-byok
- https://vercel.com/docs/ai-gateway/models-and-providers
- https://vercel.com/ai-gateway/models?freeTier=true
- https://ai-gateway.vercel.sh/v1/models
- https://vercel.com/docs/ai-gateway/pricing
- https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data
- https://ai-sdk.dev/providers/ai-sdk-providers/ai-gateway

## Configuration, cost and abuse controls

Server-only: AI_GATEWAY_API_KEY (existing Production secret), RUANG_AI_TEXT_MODEL, RUANG_AI_VISION_MODEL, RUANG_AI_ENABLED (false is a kill switch), optional RUANG_AI_TIMEOUT_MS (capped at 25 seconds). No NEXT_PUBLIC credentials. Missing key fails closed, including on Vercel: no implicit OIDC or alternate credential fallback. No key is needed for builds, manual planning or mock unit tests. Preview/local secrets are not assumed configured.

Explicit consent and action per request; none on page load/input changes, no background regeneration/chains/tools. One generation call, maxRetries 0, max 2,400 output tokens, 28,000-character context bound, 25-second deadline, no model fallback. Session-memory result reuse for unchanged inputs (ten-minute TTL, twelve results); SHA-256 keys avoid retaining raw image keys. Concurrent same-request sharing and sequential duplicate suppression avoid repeated submissions within one server instance.

Same-origin/protocol checks, strict JSON schemas, streamed 1.6MB body cap, actual sharp image decoding/type/pixel checks. Input JPEG/PNG/WebP images up to 10MB/24MP are locally resized to 1600px JPEG, metadata stripped, under 1MB encoded payload. Server accepts max 2000px, 4MP and 1MB compressed, no animated images/URLs/SVG. Context excludes reference images and unknown local metadata. Pasted text max 6,000 characters; AI plan input supports twelve selected/twenty recorded equipment entries. Unsupported/oversized plans can still use the normal report.

Best-effort **per-instance** limits: hashed platform IP (shared bucket outside trusted Vercel), eight actions per ten minutes, five-second cooldown, forty actions total per ten minutes and eight in flight; bounded expiring bookkeeping. These are **not durable distributed rate limits** and reset with cold starts. Public same-origin endpoints are not authentication. Keep the existing Gateway $4 key budget/free-credit controls; no spending settings have been changed. For a public high-traffic launch, configure existing Vercel Firewall protections/dashboard budget alerts or explicitly authorise a durable limiter. No paid limiter is silently added. Set RUANG_AI_ENABLED=false and redeploy to disable immediately at application level.

Rate/credit/model/auth errors, invalid outputs and timeouts return short safe manual fallbacks; no raw provider errors/prompts/images/planning data are logged. No provider retry after timeout. Prompt instructions isolate source material as untrusted; literal pasted measurement evidence and product/price fields are checked before normalisation, with explicit review for images. These measures reduce prompt-injection/hallucination risk; they do not establish model accuracy or clinical validation. React renders text only, never generated HTML.

## Local persistence and privacy

Original `ruang:plan:v1` schema/key and legacy data remain compatible. Separate `ruang:ai:v1` holds only explicitly saved confirmed text observations and a summary with exact canonical source fingerprint, timestamp and model. No original/processed photos are saved there. Plan reference images remain governed by Phase 7 limits and are stripped from AI requests. Session results are in memory only and disappear on refresh/close. AI local save failures preserve the original plan and show an error.

Each action displays external processing consent. Avoid people, patient names, identification, medical records/private documents. Gateway/provider processing and retention are external service policies; RUANG does not promise provider-side deletion or zero retention. The manual path is fully optional and never requires consent to AI. Delete saved observations/summary using their buttons; clear site data to remove the browser-local plan.

## Verification and phone testing

Routine unit tests inject provider responses and must not set a real key or call Gateway. Browser fixtures intercept the six endpoints only in a test browser; no production demo/mock-success switch exists. Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

On https://ruang-homecare.vercel.app/ using iPhone Safari or Android Chrome:
1. Open Find equipment with AI, describe non-sensitive planning needs in English/BM/Mandarin, consent, submit and follow Explore equipment. Manual Start planning opens Equipment; Resume My Plan remains direct.
2. Equipment → Add custom equipment → Extract specifications with AI. Paste `Overall width: 900 mm; Overall length: 2000 mm` (or a legible screenshot). Confirm review shows 90/200cm, inspect evidence/unknown transport values, edit as needed, explicitly confirm, apply, then save the equipment.
3. Check your space → Understand your room. Upload a room image without people/documents, consent and analyse. Edit/dismiss tentative findings; confirm/save observations if desired. Photo analysis is optional and never supplies room measurements.
4. Enter actual confirmed measurements and all selected allowances in Space Check, then use AI Planning Insights. Explain results or request layout alternatives, preview an orientation, explicitly apply it, and save if desired. Confirm allowances stay unchanged. Doorway/Compare have the same contextual explanation action with the original deterministic results still visible.
5. My Plan → consent → Generate AI Summary. Review all seven sections, choose Save AI summary locally, then View report → Print / Save as PDF. Copy/download summary includes a saved AI summary. Change a saved floor value and confirm OUTDATED appears without a new request.
6. To test unavailable behaviour locally, omit AI_GATEWAY_API_KEY or set RUANG_AI_ENABLED=false; all manual forms, reports and 3D/AR must continue working.

Physical supported iPhone/Android tests remain necessary for AR. Desktop/iPhone-user-agent USDZ conversion tests cannot establish native Quick Look success; the prior imported-model blank Quick Look issue is not claimed fixed. Phase 9 still needs licensed matching care-equipment GLBs/optional USDZs, source/attribution, real Malaysian product/supplier data and independently confirmed dimensions. No illustration or mesh bounds are presented as a verified product or physical calibration.

### Reproducible browser checks

After starting a production build locally, run `RUANG_TEST_BASE_URL=http://localhost:3000 node scripts/verify-phase8.mjs` with Playwright/Chromium available in the test environment. `RUANG_PLAYWRIGHT_MODULE` can point to the environment's existing Playwright module; no browser dependency is added to the application. Optional RUANG_TEST_PDF and RUANG_TEST_SCREENSHOT paths write synthetic test artifacts. All six API calls are intercepted by this script; `tests/ai-fixtures.json` is test-only and never imported into application code. It checks user-triggered calls/session reuse, extraction review, room image editing/dismissal, explicit orientation apply, summary save/staleness, loading/error/manual fallback and 320/375/390/414/430/768/1280px layouts.

### Implementation verification

ESLint, TypeScript, all **65 automated tests** (50 retained + 15 AI tests) and production build passed. New tests cover six schemas/provider paths, missing keys/kill switch, structured-output rejection, unknown catalogue IDs, unsupported models, rate/credit errors, deadlines, concurrent/sequential duplicates, image/body/origin validation, prompt/source isolation, literal scalar/unit evidence, deterministic conversions, ranges/contradictions, context minimisation, original regression geometry and stale summary/export behaviour. No real Gateway/Hi3D calls run in these checks.

Production-server browser checks passed for all six contextual workflows and responsive layouts; a local real HTTP request without a key returned the documented 503 manual fallback. Existing custom equipment, independent allowances/rotation, doorway, shared comparison/preference, checklist/data migration, report/text/A4, distinct textured GLBs, optimisation/replacement/removal, viewer controls, sample-chair import, actual USDZ conversion/unlit repair/uniform 30cm normalisation and mock generation/reload regressions passed. The AI-augmented fixture report exported as three A4 pages; its extracted content and layout were inspected. No physical AR success or automatic PDF download is claimed.

Live Production smoke results and the release commit/deployment are reported separately after deployment; local/Preview tests cannot verify the Production-only secret. The authorised live smoke plan is limited to one synthetic text discovery and one synthetic vision extraction request, with no automatic retries.

### Live Production smoke verification

Two synthetic requests only were submitted on 4 December 2026 (Malaysia), with no retries: text discovery and image specification extraction. Both returned HTTP 200 with `source: live-ai` and `google/gemini-2.5-flash-lite`, establishing Production key access for text and vision. Discovery returned valid existing catalogue IDs. Vision read overall width 900mm and overall length 2000mm, leaving height/transport unknown. Its no-ambiguity string was `None`; the initial conservative converter treated this as ambiguity. The follow-up recognises exact no-ambiguity sentinels and replays that response offline to validate 90/200cm, while real contradictory/range warnings remain blocked. No additional live calls were made. The other four feature actions passed provider-injected/browser tests but were not individually live-smoke-tested. Credit balance or billing totals were not inspected or changed.

The initial release and follow-up are normal history-preserving commits on main; Vercel Production status and latest SHA are reported in the completion message. All primary/contextual production routes returned HTTP 200 and the new Home discovery entry was served.
