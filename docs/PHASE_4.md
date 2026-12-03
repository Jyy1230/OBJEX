# RUANG Phase 4 review and deployment

## Review routes

`/` Home; `/equipment` catalogue; `/equipment/care-bed` (and wheelchair, walking-frame, commode) details; `/import` or `/create` GLB import; `/preview` licensed sample 3D/AR; `/space-fit` manual footprint check; `/compare` comparison; `/my-plan` readiness summary. `/tools/generation` preserves the earlier generation regression interface outside primary navigation.

Catalogue entries are examples with original illustrations, not verified inventory. Equipment has no bundled matching GLB. No retailer, supplier, price, stock or medical claims are fabricated. Fit calculations are axis-aligned rectangles using user measurements; optional clearance is on every side. My Plan is local to a browser and downloads text; models are not saved.

The referenced RUANG_Product_Brief.pdf was not available. Compare against it before approving the branch. Physical iOS/Android AR regression testing remains required; do not treat desktop capability detection as proof of AR rendering.

## GitHub rename (manual action needed)

The repository update API returned HTTP 403 “Resource not accessible by integration”. No rename was performed and the remote remains https://github.com/Jyy1230/OBJEX. GitHub currently reports public visibility; it was preserved, despite earlier conversation describing a private repository.

1. Open the existing repository → Settings → General → Repository name.
2. Change OBJEX to RUANG; preserve visibility, collaborators and history. Do not create a second repository.
3. Set description: “An AI-assisted AR home care readiness planner for Malaysian families and caregivers.”
4. Update your checkout: `git remote set-url origin https://github.com/Jyy1230/RUANG.git`.
5. Verify branches including feature/ruang-rebrand and the existing teammates' branches remain present. Check Vercel Git linkage after renaming.

## Vercel rename (manual action needed)

No Vercel management connection or token is available in this workspace. Existing production is https://objex-livid.vercel.app; Phase 4 stays on the review branch, with main and production preserved.

1. Open the existing **objex** project, Settings → General → Project Name; rename it to **ruang**. Do not create/delete a project or change plans.
2. Settings → Git: verify it is connected to the renamed existing repository, with main as production branch and preview deployments enabled. Reconnect the same repository only if required.
3. Settings → Environment Variables: preserve all values and scopes; confirm `HI3D_MOCK_MODE=true` for Production and Preview.
4. Settings → Domains: check availability of `ruang.vercel.app`, then `ruang-care.vercel.app`, `ruang-homecare.vercel.app`, or `ruang-ar.vercel.app`. Assign only an available option to this project. None of these domains has been verified or reserved by this implementation.
5. Keep `objex-livid.vercel.app` as an alias if supported. If Vercel removes it during renaming, re-add it to the same project or configure a redirect where supported; verify before changing DNS or removing any domain.
6. Open the feature/ruang-rebrand Preview Deployment; review branding and run the steps below. Do not merge until approved. After review, use a normal merge and verify production and old alias again.

## Manual review checklist

- Test Home → category filter → details → add to plan → check space → compare → summary download.
- Enter known measurements, test fits, clearance review, overflow and invalid values. Reload My Plan; ensure values persist. Never interpret results as clinical safety.
- On iPhone Safari over HTTPS: import a known GLB from Files, check actual geometry/materials, replace/remove, rotate/zoom/reset, verify original vs adjusted dimensions, wait for iOS AR preparation and launch Quick Look.
- Test the exact sample chair as both hosted and imported model. Test the tiny cat and compare the approximately 30cm initial preview height. Verify Object and AR modes on a physical device. Known blank imported-model issue must remain open until this passes.
- On compatible Android: verify availability and real WebXR import placement, movement, rotation and uniform pinch scaling. Check fallback on unsupported devices.
- Ensure no generation requests are made by the primary planning journey. Keep mock mode on and do not use paid Hi3D calls.
