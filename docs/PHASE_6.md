# Phase 6 — UI refinement, workflow integration and motion

Continues from main 8e46f92. The existing feature/ruang-ui-polish branch was an ancestor of main and was safely fast-forwarded, preserving its prior commits. The user authorises a normal merge and deployment after checks, with no force push, new repository/project or domain change.

## Implemented

- Responsive hero: 32px mobile and 48–56px desktop heading, grouped fit-content CTAs and the requested copy. Start planning opens My Plan; Explore equipment opens the catalogue, so the two actions have distinct destinations.
- Three illustrated step cards: new local clay art for equipment choice, phone/AR and tape/floor plan; equal desktop cards, compact horizontal mobile cards and once-only 80ms staggered IntersectionObserver reveals. Images are explanatory concepts, never an actual AR result.
- Shared assets.ts config covers beds, wheelchairs, frames and commodes. Repository inspection found only the licensed Sheen Chair. All care-equipment models remain explicitly null; there is no sample-chair fallback. Details can render an actual configured matching model when one is supplied, but none is fabricated.
- Equipment context travels through detail → import (or clearly labelled sample) → space check → My Plan. Query IDs are validated against the catalogue. Existing plan/storage keys, confirmed measurements, draft inputs, checklist and exports are preserved.
- Import has explicit sample/own-file entry points and compact Hi3D export instructions. The sample is correctly identified as a CC0 lounge chair, not care equipment. Physical measurements are separate from geometry and AR-preview dimensions.
- Shared thumbnail resolution fixes inconsistent image lookup and handles failures. Custom GLBs are not persisted and have an explicit “Imported model” placeholder, never an unrelated product thumbnail.
- The real footprint engine is unchanged. The dynamic SVG uses chosen physical dimensions/orientation, shows overflow, grid, floor/equipment labels, measurement arrows, schematic equipment symbols and user allowance. Symbols are not precise supplier outlines. Total unused extents remain distinct from per-side clearance.
- Comparison has 96px thumbnails and aligned rows, explicit confirmation status and highlights only differing finite user-confirmed numbers. There is still one illustrative item per category; no extra model/supplier variants are invented.
- My Plan provides a measurement/allowance/supplier/share next action, saved feedback and animated checklist progress. Completion is not clinical clearance.
- CSS motion uses 180ms interactions and 250–340ms entrance effects. Reduced-motion turns off all decorative animations/transitions. Content is visible without JS/IntersectionObserver. Real model-viewer, geometry and AR containers are not transformed by decorative motion. Expand/collapse animates only where the browser supports it; native details remain functional elsewhere.

## Limits

Real licensed care-equipment GLBs, supplier data and same-category variants have not been supplied. AR availability is based on the existing actual device detection, not catalogue claims. Physical iPhone Quick Look / Android WebXR regression remains required; the known imported-model blank Quick Look issue is not claimed fixed. No paid Hi3D requests or backend changes.

## Verification

- Lint, TypeScript, all 35 unit/contract tests and production build passed. Four new tests cover context validation/URLs, real asset paths/no sample substitution, measured diagram geometry and overflow/invalid inputs.
- Browser checks passed 13 routes at 375/390/430/768/1280/1440px, images, navigation, filters, all fit states, local plans/checklists and exports.
- Full context flow passed detail → actual GLB import → confirmed space check → My Plan → displayed physical measurements. Changing equipment clears an unrelated imported file. Sample entry retains context but remains explicitly labelled as the lounge-chair sample.
- Diagram numeric/orientation labels, all four catalogue thumbnails, custom-model placeholder, forced image-network failure fallback, 96px comparison thumbnails, category limits, desktop hero sizing, hover feedback, step reveals and reduced-motion behaviour passed. Actual model-viewer computed transform remains none.
- Existing regression checks passed two distinct textured GLBs, validation, texture optimisation, drop/replace/remove, controls, USDZ generation, imported exact chair with optimisation on/off, Blob lifecycle and uniform tiny-model scaling. Mock generation/resume and server live denial passed without live provider calls.
- These are desktop browser/conversion checks, including iPhone user-agent emulation. Physical iOS/Android AR remains unverified in this task.
