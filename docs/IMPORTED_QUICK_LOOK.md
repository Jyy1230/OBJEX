# Imported-model Quick Look investigation and candidate fix

## What is confirmed, and what is not

The user reports the built-in chair works on a physical iPhone 13 Pro, while imported models render in the web viewer but are blank in Quick Look AR and Object modes. The reported `lowpoly_kimono_cat.glb` geometry is approximately 0.7 × 0.4 × 0.7 cm (width/depth/height). The actual cat GLB was not supplied for inspection; a fixture with those dimensions exercises the scale logic. No physical iPhone was available for this implementation. **Do not claim the physical iOS bug is fixed until it is retested.**

Reproduction against the installed model-viewer 4.4.0 converter in Chromium:

| Input/path before changes | USDZ result |
| --- | --- |
| Built-in Sheen Chair URL | Four geometry layers, approximately 8.28 MB |
| Exact same SheenChair.glb imported, optimisation off | Four geometry layers, approximately 8.28 MB |
| Exact same SheenChair.glb imported, optimisation on | Four geometry layers, approximately 8.28 MB |
| Original unlit-material GLB fixture | Web 3D renders, but USDZ is 875 bytes with only model.usda and **zero geometry** |

The installed Three.js USDZExporter skips meshes whose materials are not MeshStandardMaterial. glTF `KHR_materials_unlit` is loaded as MeshBasicMaterial, so a model made entirely of unlit meshes can silently export a valid ZIP containing an empty scene. A ZIP header or a successful conversion promise alone does not establish a visible AR model. This is a confirmed export defect; whether the user's cat uses this material needs checking against the actual file.

The tiny reported geometry is a separate visibility risk: GLB coordinate lengths are metres by specification, but exporters may encode unintended units. A 0.007m-high object is 0.7cm high. That explains an unusually small starting AR object, but does not by itself prove the cause of both blank Quick Look modes. Both scale and conversion are addressed.

## Implementation

- Original web GLB, buffers, geometry, UVs and material settings stay intact. For iOS conversion only, unlit materials are adapted to PBR-compatible materials in a separate local GLB copy. Base colour, texture and alpha bindings are retained; metallic/roughness use a non-metallic approximation. Lighting can differ from unlit shading.
- PBR imports use the loaded viewer's converter. Unlit conversion uses a temporary, noninteractive model-viewer instance of the AR copy. It is removed and its GLB URL released after conversion. No private scene symbols, server uploads or sample substitutions are used.
- Conversion waits for load and reactive readiness and clamps conversion textures to 2048px. The USDZ archive is checked for actual mesh geometry and root references. Empty conversion is rejected with a clear error, leaving the 3D viewer usable.
- iPhone/iPad prepare the imported USDZ **before** enabling the AR action. Launch uses a direct Safari `rel="ar"` link with an image child and `.usdz` download name, synchronously from the user's click. Its URL is retained across the native handoff, rather than immediately revoked after clicking. Replace/remove/unmount invalidates the asset; cancelled or obsolete conversions cannot replace the current model's asset.
- Built-in sample and existing HTTPS generation-result AR paths retain their previous activation flow. No optional USDZ import was added: automatic conversion covers the reproduced material case.
- Texture optimisation is unchanged. Testing the exact sample with optimisation on/off did not reproduce a geometry-loss defect. Tests continue to check optimiser geometry/index/UV preservation.

## Uniform initial scale

Only imported files are considered for preview normalization. Ordinary-sized imports retain scale 1; the chair remains unchanged. An import whose longest geometry dimension is below 5cm or above 10m is flagged and uniformly sized toward 30cm height. Extremely flat/elongated models are bounded to avoid creating an enormous preview (longest side capped at 3m; flat models target 30cm longest side).

For the cat's reported height, `0.30 / 0.007 = 42.857142857…`. All three axes receive that same factor. Expected initial preview is approximately **30.0cm wide × 17.1cm deep × 30.0cm high**, while the original geometry values remain separately displayed. These are visual-preview values, never verified physical product measurements. The source file is not rewritten. Pinch-to-scale remains enabled.

The transform is applied before loading the scaled viewer and before creating the conversion instance, so it is included in the USDZ transform matrices. A post-load scale edit in model-viewer 4.4.0 was also found to call ARRenderer.onUpdateScene while no AR scene exists, producing a null-scene error; recreating with the initial transform avoids that upstream error without changing the installed library or sample workflow.

## Verification

- 22 unit tests: existing generation security/mock flow, GLB and texture checks, immutable AR-only material adaptation, empty USDZ rejection, platform detection, tiny/oversized uniform scale and unchanged chair scale.
- Lint, TypeScript checks and production build pass.
- Chromium iPhone-UA conversion tests: a tiny unlit fixture exports **one connected geometry layer**, retains its original GLB material in 3D, shows separate original/preview dimensions, and includes an equal approximately 42.857× diagonal scale in the exported USDZ (0.3m height).
- Replacement with a different PBR file exports that file's geometry; prior USDZ URLs are revoked only on replacement. Exact sample-chair imports with optimisation both on and off export four geometry layers at scale 1. Tests have no browser page errors and no horizontal overflow at 360/390/768/1440px.
- No Hi3D calls or credit use. Mock configuration remains true.

These tests do not validate Safari's native handoff, camera tracking, placement or actual device material rendering. The URL-lifetime change is defensive hardening, not a physically proven cause of the reported failure.

## Physical iPhone 13 Pro retest

1. Open the newly deployed HTTPS `/preview`. Confirm the built-in sample still works in Quick Look AR and Object modes.
2. Save the exact bundled `/models/sheen-chair/SheenChair.glb` to Files. On `/create`, import it with optimisation off. Wait for **iOS AR is prepared**, then tap View in AR. Repeat with optimisation on. It must remain the chair and retain its approximately 68.6cm height, without normalization.
3. Import the actual `lowpoly_kimono_cat.glb`. Confirm original height approximately 0.7cm and adjusted initial height approximately 30cm, with equal scaling on all axes. Wait for preparation, then check **both Object and AR modes**. Confirm the cat appears, rather than a sample replacement.
4. Test placement, movement, rotation and pinch scaling; preserve proportions. Close and reopen Quick Look, replace with another model, and repeat. Check optimisation on/off and material appearance.
5. If either mode remains blank, retain the failing original GLB, iOS version, preparation message and reported geometry/preview dimensions. Inspect that exact asset and its generated USDZ rather than declaring success or substituting a sample. Complex material/animation/compression compatibility or Safari-specific behaviour may need further work; a matching external USDZ would be a fallback only if automatic conversion cannot support that file.
