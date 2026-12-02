import test from "node:test";
import assert from "node:assert/strict";
import {compareSeries,renderComparison} from "../experimental/workspace/src/comparison.js";
const a=[12,18,16,24,20,28,26],b=[9,13,17,14,19,22,18];
test("comparison is exact, signed and bounded",()=>{
 assert.deepEqual(compareSeries(a,b,2),{primary:144,baseline:112,delta:32,daily:{label:"Day 3",primary:16,baseline:17,delta:-1}});
 assert.throws(()=>compareSeries(a,b,7),RangeError);
 assert.throws(()=>compareSeries(a,[1],0),RangeError);
});
test("comparison renderer uses dashed line and inspection marker without untrusted HTML",()=>{
 const doc={createElementNS:(ns,name)=>({name,attrs:{},setAttribute(k,v){this.attrs[k]=v;}})};
 const svg={ownerDocument:doc,replaceChildren(...nodes){this.nodes=nodes;},append(...nodes){this.nodes.push(...nodes);}};
 renderComparison(svg,a,b,0);
 assert.ok(svg.nodes.some(n=>n.attrs["stroke-dasharray"]==="5 4"));
 renderComparison(svg,a,b,6,{compare:false,type:"area"});
 assert.ok(!svg.nodes.some(n=>n.attrs["stroke-dasharray"]==="5 4"));
 const before=svg.nodes;
 assert.throws(()=>renderComparison(svg,a,b,0,{type:"radial"}),RangeError);
 assert.equal(svg.nodes,before);
});
