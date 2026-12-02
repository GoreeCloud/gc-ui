import test from "node:test";
import assert from "node:assert/strict";
import {operationFeedback,OPERATION_STATES,traceTransition,availableActions,traceProgress} from "../lab/craft-operations.js";
const doc={createElement:tag=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},append(...nodes){this.children.push(...nodes);}})};
test("all ten operational states reuse semantic feedback",()=>{
 for(const state of Object.keys(OPERATION_STATES)){const el=operationFeedback(state,doc);assert.equal(el.attrs["data-gc-async-state"],state);assert.equal(el.attrs.role,"status");}
 assert.throws(()=>operationFeedback("__proto__",doc),RangeError);
});
test("approval gates execution and completion",()=>{
 let s="review";assert.throws(()=>traceTransition(s,"start"),RangeError);
 s=traceTransition(s,"approve");s=traceTransition(s,"start");s=traceTransition(s,"finish");
 assert.equal(s,"complete");assert.deepEqual(availableActions(s),["reset"]);
 assert.throws(()=>traceTransition("declined","start"),RangeError);
 assert.throws(()=>traceTransition("running","reset"),RangeError);
 assert.equal(traceTransition("running","cancel"),"cancelled");
 assert.equal(traceTransition("running","fail"),"failed");
 assert.equal(traceTransition(s,"reset"),"review");
});
test("trace progress never fabricates percentage or completion",()=>{
 const running=traceProgress("running",doc);assert.equal(running.children[0].attrs.value,undefined);
 const done=traceProgress("complete",doc);assert.equal(done.children[0].attrs.value,"1");
});
