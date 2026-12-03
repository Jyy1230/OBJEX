import { test } from "node:test";
import assert from "node:assert/strict";
import { importedPreviewScale } from "../src/lib/ar/imported-scale";

test("reported 0.7cm cat becomes 30cm high using exactly one uniform factor", () => {
  const original={x:0.007,y:0.007,z:0.004};const scaled=importedPreviewScale(original);
  assert.equal(scaled.reason,'small');assert.ok(Math.abs(scaled.factor-42.857142857)<1e-8);
  assert.equal(scaled.dimensions.y,0.3);assert.equal(scaled.dimensions.x,0.3);
  assert.ok(Math.abs(scaled.dimensions.z/scaled.dimensions.y-original.z/original.y)<1e-12);
  assert.deepEqual(original,{x:0.007,y:0.007,z:0.004});
});
test("sample chair and ordinary imports keep original scale; oversized imports shrink uniformly", () => {
  assert.equal(importedPreviewScale({x:0.8266,y:0.6862,z:0.5703}).factor,1);
  assert.equal(importedPreviewScale({x:1,y:2,z:3}).factor,1);
  const large=importedPreviewScale({x:20,y:40,z:30});assert.equal(large.reason,'oversized');assert.equal(large.dimensions.y,0.3);assert.ok(Math.abs(large.dimensions.x/large.dimensions.z-20/30)<1e-12);
});
test("flat/extreme shapes are bounded; invalid dimensions are rejected", () => {
  assert.equal(importedPreviewScale({x:20,y:0,z:10}).dimensions.x,0.3);
  assert.ok(importedPreviewScale({x:100,y:0.01,z:1}).dimensions.x<=3);
  for(const dimensions of [{x:0,y:0,z:0},{x:NaN,y:1,z:1},{x:-1,y:1,z:1}])assert.throws(()=>importedPreviewScale(dimensions));
});
