# Imported GLB models — Joeye integration

The normal merge retains `Joeye` commit `570d6a1` and its GLB importer, texture optimiser and graphics-memory error message. There is one GLB import component, `src/features/create/glb-upload.tsx`, below the existing image-generation flow on Create. The unfinished alternative local implementation is preserved in the Git stash named `Preserve unfinished Phase 3B local work before Joeye integration`; do not apply it wholesale over this merge because it includes an alternative importer.

## Using the importer

1. Export a binary `.glb` from Hi3D or another tool with buffers/textures embedded.
2. Open `/create` and find **Already made a model in Hi3D? → Import 3D Model**.
3. Select a file (including iPhone Files) or drop one file onto the upload panel on desktop. Up to 50 MB; smaller exports are recommended for phones.
4. Wait for validation/preparation and rendering. The filename and original/loaded sizes identify the actual imported model. Invalid replacements remove the old preview so an old model cannot be mistaken for a successful import.
5. Drag/zoom, use auto-rotation/reset, inspect model bounding-box dimensions, then try **View in AR** on a supported device.
6. Choose another file to replace it, or Remove model. Reloading clears local imports; files and blob URLs are not persisted or sent to a server.

The glTF 2.0 header, declared file size, chunk ordering/alignment/bounds, JSON, mesh data and embedded-resource policy are checked before the Khronos glTF Validator checks model references/accessors. External URI dependencies are rejected so missing or third-party textures cannot silently replace the intended appearance. iPhone files with empty/generic MIME types are accepted based on `.glb` plus actual contents. Validation reports errors; renderer failures and lost WebGL context have separate messages. Complex extensions may still be unsupported by a particular renderer or AR converter.

## Texture optimisation

The teammate's optimisation remains enabled by default: embedded PNG/JPEG/WebP textures larger than 2048px are downscaled to at most 2048px, preserving aspect ratio. Buffer views are repacked with alignment; geometry/index/UV bytes, node transforms and material bindings are retained. Shared image buffer-view MIME metadata is updated consistently. Meshopt-compressed buffer layouts and unknown trailing chunks are left untouched to avoid invalidating direct binary offsets. Unsupported codecs/layouts may remain at original resolution.

Disable **Optimise large textures for mobile** before selecting a file to preserve original texture resolution. Files that cannot be safely processed, or whose optimised output fails validation, fall back to the original imported file with an explanatory note. There is never a sample substitution. An HTML canvas fallback supports browsers without OffscreenCanvas. Very large images/models can still exceed phone memory: use a lower-resolution export if necessary.

## AR and proportions

The existing model-viewer implementation handles camera controls, floor placement, movement/rotation and uniform scaling. There are no independent axis-stretch controls; ordinary imports start at `1 1 1`; unusually small/large imports receive a labelled uniform initial preview adjustment (see IMPORTED_QUICK_LOOK.md). Geometry dimensions are GLB X/Y/Z extents (displayed Width/Depth/Height in centimetres), not verified physical measurements; AR resizing does not rewrite them.

For local GLBs, the viewer owns the object URL, creates a fresh one on retry/reveal, and revokes it on replacement/unmount. iOS imports now precompute and validate a USDZ asset and retain its URL across native handoff; see [Quick Look investigation and physical retest](IMPORTED_QUICK_LOOK.md). Query strings are never appended to blob URLs. iOS Quick Look generates USDZ from the loaded model on demand; compatible Android browsers use immersive WebXR. Android Scene Viewer cannot download a private browser `blob:` URL and is deliberately excluded for imports. Existing HTTPS sample/Hi3D result URLs keep their original AR modes. Unsupported devices retain fully interactive 3D with a clear explanation.

USDZ conversion is not guaranteed to reproduce every glTF extension/material. PBR conversion was exercised in Chromium; materials such as unlit/custom extensions may be unsupported by the library's USDZ exporter. Verify the actual imported model in Quick Look, not just in the web viewer.

## iPhone Safari manual check

1. Save a Hi3D GLB in Files; use the HTTPS production `/create` URL in Safari.
2. Import it from Files, wait for the actual model and inspect dimensions/textures. Try optimisation on/off with a large-texture export.
3. Tap View in AR, wait for USDZ conversion and Quick Look, then choose AR mode if offered.
4. Scan a well-lit horizontal surface, place/move/rotate and pinch to scale. Confirm the original proportions, texture appearance and return navigation.
5. Replace with a different GLB and repeat. Try a corrupt file, unsupported device and a large file; check useful failures rather than sample fallback.

Physical-device camera/tracking, Quick Look launch, placement gestures, material fidelity and memory/performance still require manual testing for these imported models. The previously reported sample-model iPhone test does not establish that arbitrary imported files pass.

## Integration verification

Automated tests cover valid/invalid GLBs, size/extension/header/chunk/reference checks, external-resource rejection, and texture repacking with unchanged geometry/indices/UVs/material bindings. Browser checks exercise distinct uploaded textured models with known dimensions, real downscaling, drop/replace/remove, invalid replacement cleanup, viewer controls, proportional scale configuration, desktop AR fallback and actual USDZ generation. Mobile/tablet/desktop widths have no horizontal overflow. Existing image generation remains Mock by default; tests never contact Hi3D or consume credits.

The teammate's preview deployment was blocked by Vercel project access for Git author `jessyrotonin`, according to its GitHub commit status. It was not reported as a compiler failure. The integration merge uses Joan Yee <joanyee2003@gmail.com> without changing the original commit or deleting Joeye.
