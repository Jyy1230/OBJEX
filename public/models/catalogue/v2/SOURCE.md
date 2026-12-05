# Additional catalogue assets — v2

Project-owner supplied files:

- `originals/remeds-manual-triple-crank-hospital-bed.glb` → BED-003.
- `originals/remeds-ultra-low-electric-hospital-bed.glb` → BED-004.

Original bytes are preserved. The source GLBs describe photographic exterior recreations with interpreted hidden details; they are not manufacturer-certified physical twins. Original meshes, PBR material factors, animation tracks and embedded buffers remain unchanged in the derived web GLBs. A new parent applies only a rigid -90° rotation about Y and the audited ground offset, mapping original length X to RUANG depth Z, with the foot end facing +Z. Scale remains 1.

`bed-003.usdz` and `bed-004.usdz` use the same installed Three USDZ exporter as Google model-viewer. They represent the default static pose; the original and derived web GLBs retain their two/three animation clips. No animation-control feature has been added. World bounds and ground placement were independently checked using Three's USD loader. The source beds have no texture images; the twelve/seventeen PBR materials are preserved in the AR export. No paid API calls.

Reproduce GLB/AR preparation and audits: `node scripts/prepare-additional-beds.mjs`. Audit records live in `docs/model-audits/catalogue-v2.json` and `catalogue-usdz-v2.json`. Generate posters with the installed model-viewer and `scripts/prepare-catalogue-ar.mjs` (`RUANG_AR_IDS=bed-003,bed-004` against a running app); mobile WebP posters are 480px model renders, not supplier photographs.

BED-003 configured W×D×H is 100×207×102.42 cm. BED-004 is 100×207×58.70 cm. Only the footprint matches the researched numerical dimensions; overall heights are pose-specific geometry, distinct from supplier-listed adjustable platform heights (48–72 / 20–60 cm). Native-device rendering and scale-locking still require physical testing.

The supplied hoist exceeds the workspace's 32 MiB upload-transfer limit. The owner will resend it later. No hoist GLB, USDZ, substitute or calibration claim is included. Its future processing must correct the negative ground offset and investigate unequal footprint proportions without axis stretching.
