import {test} from "node:test";
import assert from "node:assert/strict";
import {splitRatio,ratioFromPointer} from "../lab/workspace-split.js";
test("bounded integer ratios",()=>{
 assert.equal(splitRatio(0),30);assert.equal(splitRatio(90),55);assert.equal(splitRatio(42.7),43);
 for(const invalid of [NaN,Infinity,"40",null])assert.throws(()=>splitRatio(invalid),TypeError);
});
test("pointer geometry respects logical inline direction",()=>{
 assert.equal(ratioFromPointer(400,0,1000),40);
 assert.equal(ratioFromPointer(600,0,1000,true),40);
 assert.equal(ratioFromPointer(500,100,1000),40);
 assert.equal(ratioFromPointer(900,100,1000),55);
 assert.throws(()=>ratioFromPointer(1,0,0),TypeError);
});
