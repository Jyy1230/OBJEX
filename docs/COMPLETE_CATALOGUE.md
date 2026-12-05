# Complete model-backed catalogue

This integration extends the current application; it does not rebuild the viewer or planning engine. It includes Jessy's `2df7fc6` as an ancestor. The text-size control, native-dialog confirmation/focus behaviour, mobile controls and multi-category filter sheet are preserved. New categories use that sheet and omit empty categories.

## Sources and catalogue

The owner-supplied updated RUANG Project Research Documentation PDF and explicit product mappings are authoritative. Existing research dates remain attached to unchanged records; newly updated records are dated 5 December 2026. This is supplied research, not independently verified current supplier inventory or quotations. No supplier photographs from the document are deployed.

| ID | Product | Physical default width × length × height, cm | Model |
|---|---|---|---|
| BED-001 | VITARIS 2 Function Manual Bed | 96 × 205 × — | New v3; full mesh height ~129 cm, not the listed 50 cm platform |
| BED-003 | Remeds Manual Triple Crank Bed | 100 × 207 × — | Existing v2 retained |
| BED-004 | Remeds Ultra-Low Electric Bed | 100 × 207 × — | Existing v2 retained |
| WC-001 | Lynx Lite 20-inch | 66 × 100 × 94 | Existing v1 retained |
| LEW-01 | Wellcare Electric Wheelchair | 61.12 × 94.82 × 91.24 | New v3, RM280/month |
| LEW-02 | Wellcare Electric Wheelchair | Approx. 73 × 95.2 × 98.3 | New v3, revised RM200/month |
| WF-001 | Nusa Medic MM/1407 | Provisional 58 × 53 × — | Existing v1; 88 cm geometry height remains separate |
| WA-002 | Movease Quad Cane | — × — × —; height adjusts 71–93 | New v3; mesh ~29.62 × 28.65 × 71 is not the physical footprint |
| CC-001 | Transport and Commode Chair | 47 × 70 × 94 | Existing v1 retained |
| CC-002 | Bion Commode Stationary 103 | 55 × 55 × 89, minimum configuration | New v3; height adjusts 89–99 |
| MC-001 | CUCKOO BESPOKE Massage Lounger | 65 × 120 × 106, upright | New v3; reclined 65 × 140 × 84 is a manually edited alternative |
| PL-001 | Sansevieria / Snake Plant | — × — × — overall footprint unknown | New v3, one plant/pot shown; RM149 **per set of three** |

The source plant listing's 10 × 10 cm and height 15–20 cm remain in specifications. They may describe the pot rather than the foliage, so the space check requires actual user-entered overall dimensions. No geometry values are silently substituted. The cane also requires actual width/length. Source dimension uncertainty and lack of physical verification are retained.

MC-001 has a purchase price of RM6,500 and alternative RM99/month under a five-year rental plan. Both Remeds three-month rental packages are structured alternative prices. Pricing preserves purchase/rental/package/quantity distinctions; the comparison never treats monthly rent and purchase as equivalent costs. Maximum load is optional for non-equipment objects.

BED-002 and WC-002 have no supplied matching model; H-001's earlier oversized hoist is not present in this workspace. Their product data and identifiers remain resolvable, and saved measurements/reports are retained, but new catalogue/discovery/comparison choices exclude them. Generic legacy records remain compatible. User-created equipment remains selectable without a GLB.

## Assets and preparation

- Original supplied GLBs: `public/models/catalogue/v3/originals/`, retained byte-for-byte with SHA-256 provenance.
- Hosted mobile GLBs and USDZs: `public/models/catalogue/v3/{id}.{glb,usdz}`.
- Matching lightweight model-render posters: `public/images/products/{id}.webp`.
- True orthographic overhead renders: `public/images/top-view/{id}.webp`, registered separately from physical dimensions.
- Existing five v1/v2 GLB/USDZ/model renders are unchanged.

World-space geometry was measured with existing hierarchy transforms. All new models were already upright and in metres. Only MC-001 required a +0.5299891233444214 m Y translation to ground its original scene. No independent axis scaling or mesh decimation was applied. Existing source transforms, including the cane's supplied setup, are retained. The cane's existing animation track remains; the massage chair has no reclining animation and no such capability is claimed.

LEW-01/02, WA-002, CC-002 and MC-001 had 8192px texture pairs. Mobile copies use 2048px JPEGs; all non-image buffer views, including vertex/index/normal/UV and animation data, are compared byte-for-byte. Bed and plant textures were already small enough and remain unchanged. Original full-resolution files remain separate. Mesh proportions and material assignments are preserved.

USDZs were already exported with 2048px textures. They were reused, then losslessly packaged as binary USD crate layers with uncompressed, 64-byte-aligned USDZ entries. Metre units, Y-up, ground plane, hierarchy bounds and embedded texture resolution are audited. MC-001 USDZ shrank from 58,647,216 to 22,023,411 bytes; its mobile GLB is 19,660,912 bytes. This asset is still comparatively large: thumbnails load in the catalogue, and its GLB loads only when its viewer opens. No claim is made that all phones have sufficient graphics memory.

Reproduction (only when asset processing is intentionally needed):

```sh
RUANG_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node scripts/prepare-complete-catalogue.mjs
# Offline OpenUSD is a preparation tool, not a deployed application dependency.
python3 -m pip install --target /tmp/ruang-usd usd-core
PYTHONPATH=/tmp/ruang-usd python3 scripts/compact-catalogue-usdz.py
node scripts/optimise-catalogue-textures.mjs
```

The current completed outputs are committed; do not rerun these steps just to deploy. The original USDZ export used the original GLB's materials and already-downsampled AR textures; later GLB-only texture optimisation does not require repeating conversion. Geometry, layout and model identity remain the same.

## AR policy and manual device checks

Configured catalogue assets reuse hosted GLB Scene Viewer/WebXR and hosted USDZ Quick Look. WA-002/PL-001 explicitly use approximate, uniformly scalable previews because their overall physical footprints are unknown. Existing fixed-scale catalogue policies remain for other source-configured models. Internal calibration measurements never become independently verified physical measurements.

Desktop checks do **not** prove native AR rendering or physical accuracy. On a supported iPhone Safari over HTTPS:

1. Open `/equipment/{id}` and wait for the real model to finish loading.
2. Tap **View in your room**, check Quick Look Object **and** AR mode, colours/textures, upright/front orientation and floor contact.
3. Check all seven new models; test the minimum-height cane/commode configuration and upright massage chair. For known fixed-scale footprints, compare with a tape-marked floor rectangle. Platform heights and mesh heights must not be confused.
4. For cane/plant, confirm the approximate-size message and uniform pinch scaling. Enter actual overall physical width/length separately for fit checking.
5. On compatible Android Chrome repeat launch through hosted Scene Viewer/WebXR, placement and scaling policy. Check larger assets on a lower-memory phone and verify the existing error/retry fallback.

No new model has been verified on a physical device in this task. Existing standalone upload/Quick Look conversion remains untouched, with page-memory files and no paid generation.

## Validation

- **40 focused regressions passed**: complete catalogue/assets, historical compatibility, supplier defaults/pricing, discovery filtering, check scope, saved-state transitions, per-equipment reports and comparison entry.
- Lint, TypeScript and production build passed.
- Browser smoke loaded **all 12 matching product models**, checked material presence/dimensions, GLB/USDZ MIME and range responses, AR mode flags, supplier URLs, mobile layout and absence of catalogue GLB preloads.
- Jessy's combined-category filter, A++ text-size persistence, and in-site removal-confirmation cancel passed. Bookmark → unchecked overview → saved fitting result → report/AI entry passed. Custom equipment creation and same-category comparison, unknown plant footprint inputs, independent GLB import entry and retired saved reports passed. All `/api/**` requests were blocked; no paid API calls were made.
- Seven compact USDZ packages opened in OpenUSD with metre units/Y-up, floor bounds, textures and 64-byte-aligned stored entries. Audit records live in `public/models/catalogue/v3/` and `docs/model-audits/`.

The full test suite reports **126/136 passing**, with the same **10 pre-existing failures** reproduced on clean `origin/main` commit `2df7fc6` (120/130 passing). There are no newly failing tests. These pre-existing failures concern older confirmation/allowance/readiness assertions and summary behaviour; they require separate review against the current footprint MVP. They are recorded rather than silently disabled or reported as passing.
