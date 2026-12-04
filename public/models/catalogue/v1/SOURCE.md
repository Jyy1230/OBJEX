# RUANG researched equipment — catalogue assets v1

Original GLBs supplied by the project owner as Hi3D platform exports:
- WC-001 → wc-001.glb → Lynx Lite 20-inch
- WF-001 → wf-001.glb → Nusa Medic MM/1407
- CC-001 → cc-001.glb → Transport and Commode Chair

Original files are byte-for-byte preserved. They contain one identity-transformed mesh scene, embedded PBR textures and metre metadata; all positions were independently scanned. Audit: `docs/model-audits/catalogue-v1.json` with source SHA-256 values.

The companion USDZ files were automatically exported from the corresponding GLBs using the installed @google/model-viewer 4.4 / Three.js USDZExporter, with a 2048px maximum conversion texture size. No geometric scaling, axis stretching or position/orientation corrections were applied. USDZ audits check metre units, Y-up, identity transforms, connected meshes, every point's bounds and embedded texture references. See `catalogue-usdz-v1.json`.

The project owner authorised these exports for RUANG integration. No independent ownership or supplier image licence is asserted. Source product photographs embedded in the research DOCX were inspected for mapping but NOT republished because usage permission remains unconfirmed. Product posters are labelled renders of these supplied models; no-model products use labelled category illustrations, not photographs of another product.

A numerical match against supplier research is not independent physical accuracy or native AR verification. WF-001 is provisional: its 0.88m model height is not a confirmed overall product height. Native iOS/Android fixed-scale operation still requires physical-device testing. These are offline Hi3D platform exports, not a claim of a live paid Hi3D API generation.
