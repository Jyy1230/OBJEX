# Phase 5 — RUANG clay UI enhancement

The user-supplied UI reference guides visual design, not new product specifications. Its example 96×205×90cm bed dimensions are not verified catalogue data and were not inserted into the application. No nonfunctional account/profile button or new authentication was added.

## Integration and UI

Started feature/ruang-ui-enhancement from latest main 22df485. Fast-forwarded the already completed Phase 4.1 work (7c8f772) onto the feature branch to preserve all previous work rather than duplicate it. Teammate history and branches remain intact. This phase is authorised for a normal main merge and deployment after verification.

- Home follows the reference order: wordmark, Make room for care., Plan care equipment for your home., standalone clay family scene, Start planning, compact equipment categories and three concise planning steps.
- Catalogue has All selected by default, horizontal category chips, a visible Import 3D Model action, consistent individual clay images, two mobile columns and compact example/unconfirmed labels.
- Details use a large clay illustration, unconfirmed dimension metrics, matching-model availability, an honest Import matching model primary action and preserved plan/compare/space-check actions.
- Import and preview retain advanced settings, loading/error states and all actual model controls. The real AR action is labelled View in your room, immediately after viewer controls. Model details and AR requirements are expandable; original geometry, initial AR preview and unverified physical dimensions remain distinct.
- Space check, comparison and My Plan preserve calculation and persistence behaviour. Fit statuses gain icons alongside semantic colours/text. No clinical clearance requirements are invented.
- Palette includes exact Soft Peach #F1DDD2; Inter, 20px mobile page padding, 28–32px headings, 48px controls, consistent radii and safe-area bottom navigation are retained. Decorative badges/framing are reduced.

## Assets and safeguards

Five new individual local WebP assets: clay-family, clay-bed, clay-wheelchair, clay-walker and clay-commode. Family and equipment artwork are generated conceptual clay illustrations. Equipment tiles were extracted from generated artwork and compressed; the supplied UI screenshot is never used as a page or asset. Earlier artwork remains in the repository for history/compatibility. See public/images/README.md.

The existing licensed sample chair stays available. No illustrations replace real uploaded files. GLB validation, texture optimisation, viewer/AR lifecycle and launch handlers, USDZ/scaling helpers, fit engine, saved storage keys, exports and Hi3D guards are preserved. No provider calls or paid credits are authorised. HI3D_MOCK_MODE remains true by default; .env.example is unchanged.

## Release limitations

Care-equipment matching GLBs and verified supplier/source/dimension data are still not supplied. Physical iPhone Quick Look and Android WebXR must be rechecked on actual supported devices; the known blank imported-model iOS issue remains open until verified. Desktop user-agent conversion tests do not prove native AR rendering. Free-scale previews are not calibrated physical or clinical assessments.

## Verification

Lint, TypeScript, all 31 existing unit/contract tests and production build passed. Browser regression passed 13 routes, including 375/390/430px mobile and 768/1440px tablet/desktop widths, imagery, navigation/filters, all fit states, dimension confirmation/drafts, comparison preference, saved checklist/plans and copy/download. Mock image upload/task/result regression passed with no live provider requests.

Actual imports of two distinct textured GLBs passed validation, optimisation, drop/replace/remove, dimensions, controls, desktop AR fallback and USDZ output. Desktop iPhone-UA tests passed imported exact sample-chair conversion with optimisation on/off, retained geometry, Blob lifecycle and a uniform 30cm tiny-model preview baked into USDZ. Physical iPhone/Android testing is still pending. Lifecycle/processing handlers and fit/conversion/optimisation source remain unchanged from the Phase 4.1 baseline.
