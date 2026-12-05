import test from "node:test";
import assert from "node:assert/strict";
import { saveEquipment, savedEquipmentStatus } from "../src/features/spatial/saved-equipment";
import { emptyPlan } from "../src/features/spatial/store";
import { removeSavedEquipment } from "../src/features/spatial/report-scope";
import { recordFootprint } from "../src/features/spatial/footprint";
import type { Plan } from "../src/features/spatial/types";
const totals = (p: Plan) => {
  const states = p.selected.map(id=>savedEquipmentStatus(p.measurements[id]));
  return [p.selected.length, states.filter(s=>s==="Fits").length, states.filter(s=>s==="Does not fit").length, states.filter(s=>s==="Not checked").length];
};
test("saving catalogue equipment adds membership and source sizes without a fit result or room", () => {
  const p = saveEquipment(emptyPlan(), "wc-001");
  assert.deepEqual(totals(p),[1,0,0,1]);
  assert.equal(p.measurements['wc-001'].width,66);
  assert.equal(p.measurements['wc-001'].roomWidth,undefined);
  assert.equal(p.measurements['wc-001'].footprintCheck,undefined);
  assert.equal(p.measurements['wc-001'].confirmed,false);
});
test("check, recheck, invalidation and removal preserve the overview partition without duplicate items", () => {
  let p=saveEquipment(emptyPlan(),'wc-001');
  p.measurements['wc-001']=recordFootprint({...p.measurements['wc-001'],roomWidth:120,roomDepth:140});
  assert.deepEqual(totals(p),[1,1,0,0]);
  const original=p.measurements; p=saveEquipment(p,'wc-001');assert.equal(p.measurements,original);
  p.measurements={...p.measurements,'wc-001':recordFootprint({...p.measurements['wc-001'],roomWidth:50,roomDepth:50})};
  assert.deepEqual(totals(p),[1,0,1,0]);
  p.measurements={...p.measurements,'wc-001':{...p.measurements['wc-001'],width:67}};
  assert.deepEqual(totals(p),[1,0,0,1]);
  const removed=removeSavedEquipment({...p,preferred:'wc-001'},'wc-001');
  assert.deepEqual(totals(removed),[0,0,0,0]);assert.equal(removed.measurements,p.measurements);assert.equal(removed.preferred,undefined);
});
test("saving an already measured record preserves all its original facts, metadata and preference",()=>{
  const p=emptyPlan();p.measurements['wc-001']={width:70,depth:110,source:'Owner tape',confirmed:true,roomWidth:200,roomDepth:250};p.preferred='wf-001';
  const next=saveEquipment(saveEquipment(p,'wc-001'),'wc-001');assert.equal(next.measurements,p.measurements);assert.equal(next.preferred,p.preferred);assert.deepEqual(next.selected,['wc-001']);
});
