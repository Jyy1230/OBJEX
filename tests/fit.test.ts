import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFit } from "../src/features/planning/fit";
const base={width:90,depth:210,roomWidth:180,roomDepth:300,clearance:30};
test("footprint fits with requested clearance on every side",()=>{assert.deepEqual(checkFit(base),{state:"Footprint Fits",remainingWidth:90,remainingDepth:90});});
test("footprint alone fits but clearance needs review",()=>{assert.equal(checkFit({...base,roomWidth:130}).state,"Needs Review");});
test("overflow does not fit even with zero clearance",()=>{assert.equal(checkFit({...base,roomDepth:200,clearance:0}).state,"Does Not Fit");});
test("reject invalid dimensions, missing units, negative clearance",()=>{for(const value of [NaN,Infinity,0,-1,10001])assert.throws(()=>checkFit({...base,width:value}));assert.throws(()=>checkFit({...base,clearance:-1}));});
test("exact boundary and zero clearance are accepted without changing axes",()=>{assert.equal(checkFit({...base,roomWidth:90,roomDepth:210,clearance:0}).state,"Footprint Fits");assert.equal(checkFit({...base,roomWidth:210,roomDepth:90,clearance:0}).state,"Does Not Fit");});

test("both orientations detect a fit that original orientation misses, without mutating dimensions",async()=>{
  const {assessSpace}=await import("../src/features/planning/fit");
  const input={width:205,depth:96,roomWidth:180,roomDepth:280,clearance:0,confirmed:true};
  const result=assessSpace(input);
  assert.equal(result.original.state,"Does Not Fit");assert.equal(result.rotated.state,"Footprint Fits");assert.equal(result.orientation,"rotated");
  assert.equal(result.remainingWidth,84);assert.equal(result.remainingDepth,75);
  assert.equal(input.width,205);assert.equal(input.depth,96);
});
test("explicit orientation stays selected even if the other fits",async()=>{
  const {assessSpace}=await import("../src/features/planning/fit");
  assert.equal(assessSpace({...base,confirmed:true,orientation:"rotated"}).state,"Does Not Fit");
});
test("missing or unconfirmed physical sizes cannot produce a fit",async()=>{
  const {assessSpace}=await import("../src/features/planning/fit");
  assert.throws(()=>assessSpace(base),/Confirm/);assert.throws(()=>assessSpace({...base,confirmed:false}));assert.throws(()=>assessSpace({confirmed:true}));
});
test("orientation choice prioritises requested allowance and validates unknown settings",async()=>{
  const {assessSpace}=await import("../src/features/planning/fit");
  const r=assessSpace({width:100,depth:150,roomWidth:220,roomDepth:160,clearance:20,confirmed:true});
  assert.equal(r.original.state,"Needs Review");assert.equal(r.rotated.state,"Footprint Fits");assert.equal(r.orientation,"rotated");
  // Runtime callers may contain malformed persisted data.
  assert.throws(()=>assessSpace({...base,confirmed:true,orientation:"diagonal" as "auto"}));
});
