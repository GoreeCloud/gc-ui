import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {niceScale,summarize,place,runs,nearest,describe,checkValues} from "../lab/chart-model.js";
test("scales start at zero, use round steps and always contain the largest value",()=>{
 assert.deepEqual(niceScale(92),{max:100,ticks:[0,25,50,75,100]});
 assert.deepEqual(niceScale(0).ticks[0],0);
 for(const v of [0.003,1,3,7,30,99,100,101,1234,8.1e9]){const s=niceScale(v);assert.ok(s.max>=v&&s.ticks[0]===0&&s.ticks.length<=6&&s.ticks.length>=2,v+" "+JSON.stringify(s));assert.ok(Math.abs(s.ticks.at(-1)-s.max)<=s.max*1e-9);}
 for(const v of [-1,NaN,Infinity])assert.throws(()=>niceScale(v),RangeError);
});
test("a missing reading is never treated as zero",()=>{
 assert.deepEqual(summarize([10,null,20]),{total:30,missing:1,average:15,largest:20});
 assert.equal(summarize([null]).average,null);
 assert.equal(summarize([0]).average,0);
 const points=place([10,null,20,0],{left:0,right:400,top:0,bottom:100,max:20});
 assert.deepEqual(points.map(p=>p.y),[50,null,0,100]);assert.deepEqual(points.map(p=>p.x),[50,150,250,350]);
 assert.deepEqual(runs(points).map(r=>r.length),[1,2],"the line breaks at the gap");
});
test("invalid data is refused",()=>{
 for(const v of [[],[-1],[NaN],["4"],Array(3),Array(401).fill(1),null])assert.throws(()=>checkValues(v),RangeError);
});
test("pointer position always chooses a real day",()=>{
 const box={left:30,right:100,count:7};
 assert.deepEqual([-50,30,64,99,500].map(x=>nearest(x,box)),[0,0,3,6,6]);
});
test("a day is described in plain words",()=>{
 const d={label:"Monday",unit:"minutes"};
 assert.equal(describe({...d,value:null}),"Monday: no reading");
 assert.equal(describe({...d,value:5}),"Monday: 5 minutes");
 assert.equal(describe({...d,value:5,before:null}),"Monday: 5 minutes, no earlier reading to compare");
 assert.equal(describe({...d,value:5,before:8}),"Monday: 5 minutes, 3 fewer than before (8)");
 assert.equal(describe({...d,value:8,before:5}),"Monday: 8 minutes, 3 more than before (5)");
 assert.equal(describe({...d,value:5,before:5}),"Monday: 5 minutes, the same as before");
});
test("chart styles use shared colors only",()=>{
 const css=readFileSync(new URL("../lab/charts.css",import.meta.url),"utf8");
 assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b(?=\s*[;,)])/i);assert.match(css,/forced-colors:active/);
});
