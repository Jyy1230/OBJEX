import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { validateGlb, validateGlbFile, MAX_GLB_BYTES } from "../src/lib/import/validate-glb";
import { boxGlb, packGlb } from "./glb-fixtures";

test("valid original models and bundled textured GLB pass without rewriting any bytes", async () => {
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#ff0000" } }).png().toBuffer();
  for (const bytes of [boxGlb(1,2,3,png), boxGlb(3,1,2,png), await readFile('public/models/sheen-chair/SheenChair.glb')]) {
    const before = Uint8Array.from(bytes);
    const report = await validateGlb(bytes);
    assert.ok(report.warnings >= 0);
    assert.equal(Buffer.compare(Buffer.from(bytes), Buffer.from(before)), 0);
  }
});

test("file validation accepts iPhone generic MIME by extension, rejects wrong extension and size", () => {
  assert.doesNotThrow(() => validateGlbFile({ name: "Hi3D Export.GLB", size: 2048 }));
  for(const file of [{name:'model.zip',size:100},{name:'model.gltf',size:100},{name:'empty.glb',size:0},{name:'huge.glb',size:MAX_GLB_BYTES+1}]) assert.throws(()=>validateGlbFile(file));
});

test("reject renamed files, wrong versions, truncated headers/chunks, invalid alignment and JSON", async () => {
  await assert.rejects(validateGlb(new TextEncoder().encode('This is not a model even though it was named .glb')));
  const version = boxGlb();new DataView(version.buffer).setUint32(4,1,true);await assert.rejects(validateGlb(version));
  const truncated = boxGlb().slice(0,-4);await assert.rejects(validateGlb(truncated));
  const alignment = boxGlb();new DataView(alignment.buffer).setUint32(12,7,true);await assert.rejects(validateGlb(alignment));
  const json = boxGlb();json[20]=0xff;await assert.rejects(validateGlb(json));
});

test("reject empty scenes, external resources and invalid accessor references without fetching resources", async () => {
  await assert.rejects(validateGlb(packGlb({asset:{version:'2.0'},scenes:[{}]})), /no mesh/);
  await assert.rejects(validateGlb(packGlb({asset:{version:'2.0'},meshes:[{}],buffers:[{uri:'https://example.test/model.bin',byteLength:12}]})), /external files/);
  await assert.rejects(validateGlb(packGlb({asset:{version:'2.0'},meshes:[{primitives:[{attributes:{POSITION:99}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0})), /invalid model data/);
});
