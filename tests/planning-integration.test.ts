import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { equipment } from "../src/features/planning/catalogue";
import { assetForEquipment, chairSample, contextPath, equipmentContext } from "../src/features/planning/assets";
import { assessSpace } from "../src/features/planning/fit";
import { footprintLayout } from "../src/features/planning/diagram";
test("equipment context survives each planning URL and rejects untrusted/malformed IDs",()=>{
 for(const item of equipment)for(const path of ["/import","/space-fit","/preview"]){const url=new URL(contextPath(path,item.id),"https://ruang.test");assert.equal(equipmentContext(url.searchParams.get("equipment"))?.id,item.id);}
 for(const invalid of ["https://other.test","../chair","__proto__","custom",["care-bed"],undefined])assert.equal(equipmentContext(invalid),undefined);
 assert.equal(contextPath("/import","unknown"),"/import");
});
test("every configured illustration exists; unmatched equipment never substitutes the chair",()=>{
 for(const item of equipment){const asset=assetForEquipment(item.id)!;assert.ok(existsSync(`public${asset.illustration}`));if(["wc-001","wf-001","cc-001","bed-003","bed-004"].includes(item.id)){assert.ok(asset.model);assert.ok(existsSync(`public${asset.model.src}`));assert.notEqual(asset.model.src,chairSample.src);}else assert.equal(asset.model,null);}
 assert.equal(assetForEquipment("custom"),undefined);assert.ok(existsSync(`public${chairSample.src}`));
});
test("drawing uses chosen physical measurements, orientation and allowance without changing results",()=>{
 const m={width:205,depth:96,roomWidth:180,roomDepth:280,clearance:20,confirmed:true};const r=assessSpace(m);const before=structuredClone(r);const l=footprintLayout(m,r);
 assert.equal(l.w,96);assert.equal(l.d,205);assert.equal(l.x,42);assert.equal(l.y,37.5);assert.equal(l.a,20);assert.deepEqual(r,before);assert.equal(m.width,205);
});
test("overflow remains visible in drawing extents; invalid drawing input is rejected",()=>{
 const l=footprintLayout({roomWidth:50,roomDepth:60,clearance:20},{width:100,depth:200});const [x,y,w,h]=l.viewBox.split(" ").map(Number);assert.ok(x<l.x-l.a&&y<l.y-l.a);assert.ok(x+w>l.x+l.w+l.a&&y+h>l.y+l.d+l.a);
 assert.throws(()=>footprintLayout({roomWidth:0,roomDepth:100,clearance:0},{width:10,depth:20}));
});
