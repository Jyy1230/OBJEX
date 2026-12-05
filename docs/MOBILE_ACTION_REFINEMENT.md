# Targeted mobile action refinement

This is a presentation update to the existing application. Routes, state/session behaviour, catalogue metadata, validation, calculations, AI service contracts and 3D/AR processing are unchanged.

- Shared primary/secondary controls use existing deep teal, white text for primaries, outlined secondaries, 48px minimum targets and the existing 12px control radius. The affected action groups use equal-width 50px controls with 16px gaps. Real disabled flags remain authoritative, with a muted non-interactive style. Focus outlines remain visible.
- Equipment detail actions are full-width Plan/Add controls followed by equal columns for Compare/Doorway. Existing handlers, explicit Add behaviour and query context remain.
- `ProductInfo` and shared `SupplierLink` provide supplier/price/research-date hierarchy and an outlined external link with a Lucide icon. Source URLs, new-tab/security attributes and dated quotation disclaimer remain. Legacy/custom items never gain invented supplier links.
- Compare setup cards use pale teal/white and warm beige variants, larger contained images, full-width metadata and stacked Change/Supplier actions. Shared room information and full-width helper copy are separated; the existing criteria editor is accessed through an outlined Pencil button. Missing room dimensions have a descriptive heading. Compare/Review actions align, with concise validation copy and the original detailed requirements available in a disclosure. No comparison rule or preference logic changed.
- Dedicated Preview stacks a primary Import action above outlined Check your space. Viewer controls, geometry, calibration, GLB/USDZ sources and disclosures remain intact.
- Import's “How to import” section is a static numbered list with Lucide icons and connectors. Its steps have no links, handlers, button borders or hover affordances. Choose GLB file remains the actual upload action; device-only lifecycle, 50MB validation, optimisation, USDZ conversion, advanced settings and AR tips are untouched.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

`scripts/verify-mobile-actions.mjs` checks 320/375/390/414/1280px layouts, equal action sizes/radii, no overflow, colours, disabled flags, supplier URLs/icons, real Add/criteria-save/comparison interactions, legacy equipment, preview disclosures, actual catalogue model loading and fixed AR flags, static import instructions and real invalid-file validation. API requests are blocked. Set `RUANG_TEST_BASE_URL`, `RUANG_PLAYWRIGHT_MODULE` and optionally `RUANG_TEST_ARTIFACT_DIR`; use `RUANG_TEST_FETCH_PROXY=true` only for headless environments needing Node's TLS-validated HTTP transport.

Retained comparison, six-AI mock workflows, preparation/report/export, catalogue/model and fresh-session checks remain applicable. Native-device AR rendering is not established by desktop viewport tests; the existing physical-device test procedure still applies. No new provider integration or paid request is introduced.
