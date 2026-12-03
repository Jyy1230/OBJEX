import { test } from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { isIOSQuickLookDevice, makeQuickLookGlb, inspectUsdz } from "../src/lib/ar/imported-usdz";
import { boxGlb, packGlb } from "./glb-fixtures";
import { validateGlb } from "../src/lib/import/validate-glb";

function parse(bytes: Uint8Array) {
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12,true);
  return { json: JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length))), tail: bytes.subarray(20+length) };
}
test("PBR sample chair and PBR imported geometry are not rewritten for conversion", async () => {
  for(const bytes of [await readFile('public/models/sheen-chair/SheenChair.glb'), boxGlb()]) {
    const before=Uint8Array.from(bytes);const copy=makeQuickLookGlb(bytes);
    assert.equal(copy.adaptedMaterials,0);assert.deepEqual(copy.bytes,before);assert.equal(Buffer.compare(Buffer.from(bytes),Buffer.from(before)),0);
  }
});
test("unlit conversion copy keeps every binary byte, mesh, transform, UV, texture binding and source unchanged", async () => {
  const texture=await sharp({create:{width:2,height:2,channels:3,background:"#42c992"}}).png().toBuffer();
  const initial=boxGlb(1,2,3,texture);const parsed=parse(initial);
  parsed.json.extensionsUsed=['KHR_materials_unlit'];parsed.json.extensionsRequired=['KHR_materials_unlit'];parsed.json.materials[0].extensions={KHR_materials_unlit:{}};parsed.json.materials[0].alphaMode='BLEND';
  const source=packGlb(parsed.json,parsed.tail.subarray(8));const before=Uint8Array.from(source);
  const copy=makeQuickLookGlb(source);await validateGlb(copy.bytes);const after=parse(copy.bytes);const old=parse(source);
  assert.equal(copy.adaptedMaterials,1);assert.deepEqual(source,before);assert.deepEqual(after.tail,old.tail);
  for(const key of ['meshes','accessors','bufferViews','buffers','nodes','scenes','textures','images'])assert.deepEqual(after.json[key],old.json[key]);
  assert.equal(after.json.materials[0].extensions,undefined);assert.equal(after.json.extensionsRequired,undefined);
  assert.deepEqual(after.json.materials[0].pbrMetallicRoughness.baseColorFactor,old.json.materials[0].pbrMetallicRoughness.baseColorFactor);
  assert.equal(after.json.materials[0].pbrMetallicRoughness.metallicFactor,0);
  assert.deepEqual(after.json.materials[0].pbrMetallicRoughness.baseColorTexture,old.json.materials[0].pbrMetallicRoughness.baseColorTexture);
  assert.equal(after.json.materials[0].alphaMode,"BLEND");
});
test("USDZ guard rejects the reproduced empty export despite its valid ZIP header", () => {
  const empty=zipSync({'model.usda':strToU8('#usda 1.0\ndef Xform "Root" {}')},{level:0});
  assert.equal(empty[0],80);assert.equal(empty[1],75);assert.throws(()=>inspectUsdz(empty),/empty iOS AR scene/);
  assert.throws(()=>inspectUsdz(new Uint8Array([0,1,2])),/readable/);
  const scene=zipSync({'model.usda':strToU8('def Xform "Root" (prepend references = @./geometries/test.usda@</Geometry>) {}'),'geometries/test.usda':strToU8('def Mesh "Geometry" { point3f[] points = [(0,0,0), (1,0,0), (0,1,0)] }')},{level:0});
  assert.equal(inspectUsdz(scene).geometryCount,1);
});
test("Quick Look platform detection includes iPhone and touch iPad desktop mode, excludes desktop and Android", () => {
  assert.equal(isIOSQuickLookDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)','iPhone',5),true);
  assert.equal(isIOSQuickLookDevice('Mozilla/5.0 Macintosh','MacIntel',5),true);
  assert.equal(isIOSQuickLookDevice('Mozilla/5.0 Macintosh','MacIntel',0),false);
  assert.equal(isIOSQuickLookDevice('Android','Linux',5),false);
});
