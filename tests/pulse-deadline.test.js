import {test} from "node:test";
import assert from "node:assert/strict";
import {createPulseDeadline} from "../lab/pulse-deadline.js";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test("deadline requests abort once and preserves first cause",async()=>{
 const parent=new AbortController(),events=[];
 const d=createPulseDeadline({signal:parent.signal,timeoutMs:5,onAbort:c=>events.push(c)});
 await new Promise(resolve=>d.signal.addEventListener("abort",resolve,{once:true}));
 assert.equal(d.reason,"timed-out");
 parent.abort();assert.equal(d.abort(),false);assert.deepEqual(events,["timed-out"]);d.dispose();
});
test("explicit cancellation wins over deadline and observers cannot suppress abort",async()=>{
 const parent=new AbortController(),d=createPulseDeadline({signal:parent.signal,timeoutMs:5,onAbort(){throw Error("observer");}});
 assert.equal(d.abort(),true);assert.equal(d.signal.aborted,true);await sleep(15);
 assert.equal(d.reason,"cancelled");d.dispose();
});
test("pre-aborted signal and disposal",async()=>{
 const parent=new AbortController();parent.abort();
 const d=createPulseDeadline({signal:parent.signal});assert.equal(d.reason,"cancelled");assert.ok(d.signal.aborted);d.dispose();
 const fresh=new AbortController(),other=createPulseDeadline({signal:fresh.signal,timeoutMs:5});
 other.dispose();other.dispose();fresh.abort();await sleep(15);
 assert.equal(other.reason,null);assert.equal(other.signal.aborted,false);
});
test("invalid configuration rejected",()=>{
 const signal=new AbortController().signal;
 for(const timeoutMs of [0,-1,Infinity,60001,1.5])assert.throws(()=>createPulseDeadline({signal,timeoutMs}),TypeError);
 assert.throws(()=>createPulseDeadline(),TypeError);
});
