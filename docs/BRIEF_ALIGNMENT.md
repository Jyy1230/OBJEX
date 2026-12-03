# RUANG product brief alignment review

Reviewed the supplied ten-page RUANG_Product_Brief.pdf against the existing Phase 4 branch. The PDF supplies product/design direction, not permission to implement all roadmap items, use paid APIs, create assets through Hi3D, or merge main. Its suggested team roles are not an instruction to create agents. Existing 3D/AR, validation and texture optimisation logic is preserved.

| Brief pages | Alignment / refinement |
| --- | --- |
| 1–3: identity, audience, positioning | ruang., Make room for care., Malaysian family homecoming and supplier-confirmation journey retained. No first-in-market, clinical, partner or savings claims added. |
| 4–5: scope and journey | Primary navigation and contextual import preserved. Confirmed physical measurements gate fit. Missing dimensions remain visual-only/unknown. AR fallback remains the actual interactive viewer. |
| 6–7: screens and explainability | Fit compares original and 90° rectangle orientations, with a manual orientation override. Both results and selected orientation appear. The brief’s 205×96 cm footprint / 180×280 cm floor example yields total unused width 84cm and depth 75cm after rotation. These are total extents, not guaranteed per-side clearance. Draft inputs survive navigation. |
| 6: comparison and summary | Source/reference and date fields added with explicit unknown states. Comparison supports saving a preferred option. Summary includes source/date, allowance, orientation and delivery/assembly questions, with copy, download and a manual copy fallback. |
| 6, 9: AR preparation and import | Added preparation/device/camera guidance and visual-only scale status without changing viewer behaviour, Blob lifecycle, USDZ conversion or uniform scale. Physical supported-device tests are still required. |
| 8: design | Existing exact Teal/Seafoam/Linen/Ink/Sand and semantic palette, Inter, 32px hero, 24px sections, mobile padding, 16px cards, visible focus and 48px controls align. No redesign restart. |
| 9–10: exclusions and release | No live generation, credits, scanning, AI recommendations, clinical assessment or supplier API. Same feature branch and draft PR; main and production remain unchanged. |

## Content and release dependencies

- **Curated assets remain incomplete:** the brief requests 3–5 pre-generated Hi3D care-equipment models with source metadata. None was supplied. Current entries are conceptual illustrations, not a verified supplier catalogue. The only hosted GLB is the separately labelled licensed sample chair. Import accepts actual user files and never substitutes the sample. A complete curated equipment → matching model → AR demo requires the team's licensed GLBs and verified dimensions/source/date.
- Example numbers in the PDF are acceptance-test inputs, not verified specifications for the catalogue. No fabricated prices, supplier links, inventory or partnerships were added.
- User dimension confirmation is a declaration, not independent verification. Older saved plans without this confirmation retain measurements but show unknown fit until reconfirmed. Unsaved drafts are separate from the last submitted assessment.
- Free-scale AR is not calibrated physical sizing. Existing imported-model blank Quick Look issue remains open pending physical iPhone testing. No new USDZ fallback input or major AR refactor was added during this review.
- Repository and Vercel renaming remain manual; see PHASE_4.md. No new project/repository/branch, force push, paid plan or main merge is authorised.

## Verification of this refinement

- Lint, TypeScript checks and production build passed; all 31 unit/contract tests passed, including new orientation, confirmation, invalid-input and PDF-example cases.
- Production browser checks passed both orientations, manual override, physical-dimension confirmation/invalidation, restored drafts, source/date, preferred option and legacy unconfirmed plan handling.
- Clipboard-denied fallback and downloaded summary produced identical text. Mock image validation/preview/replacement, queued/generating/completed, reload/resume and resulting GLB rendering passed without live provider calls.
- Existing regression checks cover 13 routes at 360/390/768/1440px, distinct textured imports, controls, optimisation, replacement/removal, USDZ geometry and uniform 30cm tiny-model preparation. These are desktop tests, including iPhone user-agent emulation, not physical AR verification.
