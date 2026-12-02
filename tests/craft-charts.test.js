import test from "node:test";
import assert from "node:assert/strict";
import {chartData,CHART_TYPES,renderChart} from "../experimental/workspace/src/charts.js";
test("chart coordinates and capacity use shared bounded data",()=>{
 const d=chartData([12,18,16,24,20,28,26]);assert.equal(d.total,144);assert.equal(d.capacity,210);
 assert.equal(d.points[0].x,24);assert.equal(d.points[6].x,288);
 assert.equal(d.points[5].y,32);assert.ok(Object.isFrozen(d.points));
});
test("invalid and out of range series fail closed",()=>{
 for(const v of [[],Array(7),[0,0,0,0,0,0,31],[0,0,0,0,0,0,NaN]])assert.throws(()=>chartData(v),RangeError);
 assert.throws(()=>chartData([0,0,0,0,0,0,0],0),RangeError);
 assert.throws(()=>chartData([0,0,0,0,0,0,0],Number.MAX_VALUE),RangeError);
});
test("all five renderers create bounded SVG and reject unknown types",()=>{
 const doc={createElementNS:(ns,name)=>({name,attrs:{},setAttribute(k,v){this.attrs[k]=v;}})};
 const svg={ownerDocument:doc,replaceChildren(...nodes){this.nodes=nodes;}};
 for(const type of CHART_TYPES){renderChart(svg,type,[0,5,10,15,20,25,30]);assert.ok(svg.nodes.length>0);assert.doesNotMatch(JSON.stringify(svg.nodes),/NaN|Infinity/);}
 assert.throws(()=>renderChart(svg,"unknown",[]),RangeError);
});
