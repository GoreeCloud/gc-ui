import {test} from "node:test";
import assert from "node:assert/strict";
import {createPulse} from "../lab/pulse.js";
test("measured progress cannot imply completion",()=>{
 const p=createPulse(),t=p.begin(2);
 assert.equal(p.settle(t,"complete"),false);assert.equal(p.measure(t,1),true);
 assert.equal(p.measure(t,0),false);assert.equal(p.measure(t,3),false);
 assert.equal(p.measure(t,2),true);assert.equal(p.snapshot().phase,"working");
 assert.equal(p.settle(t,"complete"),true);assert.deepEqual(p.snapshot(),{phase:"complete",done:2,total:2});
});
test("cancel request is not confirmation; no concurrent operation",()=>{
 const p=createPulse(),t=p.begin(1);assert.equal(p.begin(1),null);
 assert.equal(p.requestCancel(t),true);assert.equal(p.snapshot().phase,"cancelling");
 assert.equal(p.measure(t,1),false);assert.equal(p.settle(t,"cancelled"),true);
 assert.equal(p.snapshot().phase,"cancelled");
});
test("late and forged events cannot modify a successor; failure supports retry",()=>{
 const p=createPulse(),t=p.begin(1);p.settle(t,"failed");
 const next=p.begin(1);assert.equal(p.measure(t,1),false);assert.equal(p.measure({},1),false);
 assert.equal(p.settle(t,"cancelled"),false);assert.equal(p.measure(next,1),true);
 assert.equal(p.settle(next,"complete"),true);
});
test("bounded total, immutable state, observer faults and disposal",()=>{
 const p=createPulse(()=>{throw Error("observer");});
 for(const total of [0,257,NaN,1.5])assert.throws(()=>p.begin(total),RangeError);
 const t=p.begin(1);assert.ok(Object.isFrozen(p.snapshot()));p.dispose();
 assert.equal(p.measure(t,1),false);assert.equal(p.settle(t,"failed"),false);assert.equal(p.begin(1),null);
});

test("timeout request and terminal timeout are distinct from user cancellation",()=>{
 const p=createPulse(),t=p.begin(2);assert.equal(p.measure(t,1),true);
 assert.equal(p.settle(t,"timed-out"),false);
 assert.equal(p.requestCancel(t,"timed-out"),true);
 assert.equal(p.snapshot().phase,"timing-out");assert.equal(p.measure(t,2),false);
 assert.equal(p.requestCancel(t),false);assert.equal(p.begin(2),null);
 assert.equal(p.settle(t,"timed-out"),true);
 assert.deepEqual(p.snapshot(),{phase:"timed-out",done:1,total:2});
 assert.ok(p.begin(2));
});
