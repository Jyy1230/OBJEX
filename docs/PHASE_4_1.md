# RUANG Phase 4.1 — mobile UI polish

Continues from origin/main commit 22df485, which contains the reviewed Phase 4 merge. Work stays on feature/ruang-ui-polish; do not merge automatically. The existing repository was externally renamed to Jyy1230/RUANG during this task; GitHub confirmed the redirect and the local origin now uses https://github.com/Jyy1230/RUANG.git. The existing Vercel project is now ruang, confirmed by its successful deployment check. Production supplied by the user is https://ruang-homecare.vercel.app. No repository, domain or Vercel project was created or renamed by this implementation.

## UI changes

- Compact header, distinct active navigation marker, smaller mobile headings, warm tinted surfaces and decorative Terracotta #BB7259. The five existing brand colours and success/warning/error tokens are preserved.
- Home uses locally optimised illustrative lifestyle imagery, quick AR-import/My Plan actions, compact equipment imagery and a three-step workflow.
- Catalogue uses horizontal filter chips and two-column image-led mobile cards. Equipment details prioritise the image, metrics and an honest import action when a matching GLB is unavailable.
- Import places file selection before supporting details; original optimisation defaults and validation are unchanged. Advanced Settings contains texture controls and technical import notes. No fabricated upload percentage is shown: validation/preparation is indeterminate.
- Viewer presentation uses a neutral larger stage, labelled icon controls and an adjacent AR action. Original geometry vs initial AR preview dimensions remain separate; visual-only and unsupported-device warnings stay visible. Technical and compatibility details are expandable.
- Space fit uses compact paired inputs, measurement indicators, the same proportional footprint calculation/diagram, semantic text statuses and unused-space metrics. Confirmation, orientation, validation and draft behaviour are preserved.
- Comparison uses two aligned visual columns. My Plan uses selected-equipment cards, a checklist progress indicator and existing copy/download controls. Progress means user-checked supplier questions, not medical readiness certification.

## Preserved boundaries

No changes to fit.ts, AR conversion/scaling helpers, GLB validation, texture optimisation or Hi3D backend/credit safeguards. Viewer custom-element lifecycle, AR launch handlers and importer processing handlers are retained; changes are presentation and disclosure only. Uniform scaling and proportions remain unchanged. No live provider calls or paid credits.

Images are generated conceptual artwork, labelled as illustrative/sample. See public/images/README.md. Supplier data and matching care-equipment GLBs remain unavailable. Physical iPhone and Android AR regression tests are still required, including the known imported Quick Look blank-render issue. Desktop conversion success is not physical verification.

## Review

Before/after 390px mobile captures are provided as task artifacts. Verify 360/390/430px plus tablet/desktop: filter chips, details → import, file pick/drop/replace/remove, viewer controls, fit and confirmation, comparison, plan persistence/checklist and summary export. Expand Advanced Settings or the relevant summary for technical options. Check real AR on supported phones over HTTPS before declaring AR verified.

## Verification results

Lint, TypeScript, 31 existing tests and production build passed. Local production browser checks passed 13 routes at 360/390/430/768/1440px, filter chips, active navigation, local imagery, fit states, dimension confirmation/drafts, comparison preference, plan/checklist persistence, copy fallback/download and preserved mock generation. No live Hi3D requests were made.

GLB regression passed invalid/valid files, two actual distinct textured models, texture optimisation, drop/replace/remove, dimensions, zoom/reset/rotation, desktop AR fallback and real USDZ output. Desktop iPhone-UA checks passed imported exact-chair conversion with optimisation on/off, Blob lifetime and tiny-model uniform scale baked into USDZ. These do not replace physical iOS/Android testing. Processing/lifecycle handler bodies remain unchanged from the main baseline; only presentation and controls' labels/layout were changed.
