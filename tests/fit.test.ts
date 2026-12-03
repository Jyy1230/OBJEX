import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFit } from "../src/features/planning/fit";
const base={width:90,depth:210,roomWidth:180,roomDepth:300,clearance:30};
test("footprint fits with requested clearance on every side",()=>{assert.deepEqual(checkFit(base),{state:"Footprint Fits",remainingWidth:90,remainingDepth:90});});
test("footprint alone fits but clearance needs review",()=>{assert.equal(checkFit({...base,roomWidth:130}).state,"Needs Review");});
test("overflow does not fit even with zero clearance",()=>{assert.equal(checkFit({...base,roomDepth:200,clearance:0}).state,"Does Not Fit");});
test("reject invalid dimensions, missing units, negative clearance",()=>{for(const value of [NaN,Infinity,0,-1,10001])assert.throws(()=>checkFit({...base,width:value}));assert.throws(()=>checkFit({...base,clearance:-1}));});
test("exact boundary and zero clearance are accepted without changing axes",()=>{assert.equal(checkFit({...base,roomWidth:90,roomDepth:210,clearance:0}).state,"Footprint Fits");assert.equal(checkFit({...base,roomWidth:210,roomDepth:90,clearance:0}).state,"Does Not Fit");});
