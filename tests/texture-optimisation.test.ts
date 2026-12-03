import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { boxGlb } from "./glb-fixtures";
import { validateGlb } from "../src/lib/import/validate-glb";
import { shrinkGlbTextures } from "../src/features/create/shrink-glb-textures";

function parse(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonLength = view.getUint32(12,true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)));
  const bin = bytes.subarray(28+jsonLength);
  return { json, bin };
}
test("texture repacking preserves geometry, indices, UVs, material bindings and proportions", async () => {
  const originalTexture = await sharp({create:{width:3000,height:2,channels:3,background:'#f05020'}}).png().toBuffer();
  const resizedTexture = await sharp(originalTexture).resize({width:2048}).png().toBuffer();
  const original = boxGlb(1,2,3,originalTexture);
  const result = await shrinkGlbTextures(new File([original], 'my-model.glb'), 2048, async () => ({ bytes: Uint8Array.from(resizedTexture), mimeType:'image/png' }));
  assert.equal(result.resized,1);
  const output = new Uint8Array(await result.file.arrayBuffer());await validateGlb(output);
  const before=parse(original);const after=parse(output);
  assert.deepEqual(after.json.accessors,before.json.accessors);assert.deepEqual(after.json.meshes,before.json.meshes);assert.deepEqual(after.json.nodes,before.json.nodes);assert.deepEqual(after.json.materials,before.json.materials);
  for(let i=0;i<3;i++){
    const a=before.json.bufferViews[i];const b=after.json.bufferViews[i];
    assert.deepEqual(after.bin.slice(b.byteOffset,b.byteOffset+b.byteLength),before.bin.slice(a.byteOffset,a.byteOffset+a.byteLength));
  }
  const image=after.json.bufferViews[after.json.images[0].bufferView];
  assert.equal((await sharp(after.bin.slice(image.byteOffset,image.byteOffset+image.byteLength)).metadata()).width,2048);
});
test("untextured models keep the original file", async () => {
  const original=new File([boxGlb()], 'small.glb');
  assert.equal((await shrinkGlbTextures(original)).file,original);
});
