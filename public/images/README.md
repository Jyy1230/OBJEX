# RUANG conceptual visual assets

Original image-generation artwork created for the Phase 4.1 UI request. These images are illustrative concepts, not supplier photographs, certified medical equipment, product specifications or evidence of a real installation. No Hi3D API was used.

- `home-care.webp`: warm home care lifestyle illustration, 1200px wide, approximately 89KB.
- `bed.webp`, `wheelchair.webp`, `walker.webp`, `commode.webp`: four coordinated conceptual equipment illustrations, 640×640px. Extracted from the generated contact sheet without changing the depicted objects, then WebP compressed. Approximately 13–35KB each.

Original generated PNGs are retained in the execution workspace; deployable optimised images are committed here. Use Next Image with accurate sizes for responsive delivery. Do not present these as verified supplier products or matching GLB assets.

## Phase 5 clay assets

New `clay-family.webp` is a standalone caregiver/elderly parent illustration; `clay-bed.webp`, `clay-wheelchair.webp`, `clay-walker.webp` and `clay-commode.webp` are individual square matte clay illustrations. All were generated for the supplied reference direction, not cropped from the UI screenshot. They are local optimised WebP images with conceptual alt text. They carry no supplier, calibration or product-verification claims. Older artwork is retained unchanged.

## Phase 6 workflow artwork

`step-choose.webp`, `step-ar.webp`, `step-measure.webp` are locally optimised 512px clay illustrations for equipment selection, a phone/AR concept, and a measuring tape/floor plan. They were extracted from a newly generated contact sheet, not a UI screenshot. They explain the workflow and are not actual AR screenshots, product measurements or the dynamic footprint result.

## Preparation house and clipboard

`preparation-clay.webp` is a generated decorative brand illustration created with OpenAI image generation for this preparation-journey redesign. It depicts a conceptual clay house/clipboard in RUANG's palette, with no product specifications, supplier identity, equipment geometry or measurement claims. Original output: `exec-026b06fc-d0f2-42ce-a063-a897101c7d4a.png` (kept outside the repository in the execution artifacts). Deployment asset: trimmed transparent WebP, 384 × 278, 18,544 bytes. It is not a supplier photograph, a matching GLB or an AR model.

## Researched catalogue model posters

`products/wc-001.webp`, `products/wf-001.webp` and `products/cc-001.webp` are lightweight 480px static renders captured from their exact user-supplied Hi3D GLB assets using the existing Google model-viewer. They are labelled "Hi3D model render", not supplier photographs or independent physical verification. Embedded research-document images 1–4 were matched to BED-001/WC-001/WF-001/CC-001 but are not deployed: the document says image usage permissions remain unconfirmed. Products lacking supplied models use explicitly labelled category illustrations. Existing clay assets remain on Home/category/supporting UI.

Additional catalogue: `products/bed-003.webp` and `bed-004.webp` are renders of the corresponding owner-supplied bed models after rigid axis alignment; see `docs/ADDITIONAL_CATALOGUE.md`. `hoist-category.svg` is an original generic line illustration, not the iElder product or its unavailable model. No new supplier photographs are published.

## Homepage category illustrations — December 2026

- `comfort-wellness.webp`: owner-supplied `Elegant Ivory Massage Recliner.png`, pastel blue background.
- `home-living.webp`: owner-supplied `Snake Plant in Ivory Planter.png`, pastel green background.

Both supplied in `Snake Plant in Ivory Planter.zip`. Converted from 1254×1254 PNGs
into 768×768 WebP (quality 84), without cropping, added padding or altered colours.
These are conceptual homepage category illustrations, not product renders or
verified supplier photographs. Product images, models and catalogue data are unchanged.

## Transparent catalogue model renders

`catalogue/{id}.webp` contains catalogue-only transparent renders from the existing
matching GLBs, with a separately softened ground shadow. Original `products/`
images remain in use elsewhere. There is no white-background colour removal.
Source hashes and output sizes are in `src/features/planning/catalogue-thumbnails.json`;
see `docs/CATALOGUE_THUMBNAILS.md` for the read-only rendering and verification steps.
