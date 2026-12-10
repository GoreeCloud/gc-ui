import test from "node:test";
import assert from "node:assert/strict";
import {createSupportDraft} from "../src/support-draft.js";
import {createPrivateSupportDelivery} from "../lab/private-support-delivery.js";
function fixture(overrides={}){
 const draft=createSupportDraft();draft.update({summary:"Synthetic bug",description:"Synthetic description"});
 const calls=[];let seq=0;
 const host={draft,destination:{id:"private-support",label:"Private support",visibility:"private"},createRequestId:()=>"request-"+(++seq),
  authorize:async envelope=>{calls.push(["authorize",envelope]);return true;},
  send:async envelope=>{calls.push(["send",envelope]);return {requestId:envelope.requestId,destinationId:envelope.destination.id,status:"accepted",reference:"receipt-1"};},
  verifyReceipt:async(receipt,envelope)=>{calls.push(["verify",receipt,envelope]);return true;},...overrides};
 const delivery=createPrivateSupportDelivery(host);
 const prepare=()=>delivery.prepare(draft.preview());
 return {draft,delivery,calls,prepare,host};
}
test("preview is local and only exact confirmed reviewed payload is handed off",async()=>{
 const f=fixture();const review=f.prepare();assert.equal(f.calls.length,0);
 assert.ok(Object.isFrozen(review)&&Object.isFrozen(review.report.fields));
 await assert.rejects(f.delivery.confirm({...review}));assert.equal(f.calls.length,0);
 const result=await f.delivery.confirm(review);assert.equal(result.status,"accepted");assert.equal(result.reference,"receipt-1");
 assert.equal(f.calls[1][1],review);assert.deepEqual(f.calls.map(x=>x[0]),["authorize","send","verify"]);
 await assert.rejects(f.delivery.confirm(review));assert.throws(()=>f.prepare());
});
test("private destination only; copy is immutable",()=>{
 assert.throws(()=>fixture({destination:{id:"public",label:"Public",visibility:"public"}}));
 const f=fixture();f.host.destination.id="other";assert.equal(f.prepare().destination.id,"private-support");
});
test("draft edits or cancel invalidate confirmation",async()=>{
 const f=fixture();let r=f.prepare();f.draft.update({summary:"Edited"});await assert.rejects(f.delivery.confirm(r));
 r=f.prepare();assert.equal(f.delivery.cancel(),true);await assert.rejects(f.delivery.confirm(r));assert.equal(f.calls.length,0);
});
test("authorization refusal and exceptions never call transport",async()=>{
 for(const authorize of [async()=>false,async()=>{throw Error("denied");}]){
 const f=fixture({authorize});assert.equal((await f.delivery.confirm(f.prepare())).status,"denied");assert.equal(f.calls.length,0);assert.equal(f.draft.read().summary,"Synthetic bug");}
});
test("async authorization rechecks draft and prevents concurrent confirmation",async()=>{
 let resolve;const f=fixture({authorize:()=>new Promise(r=>{resolve=r;})});const review=f.prepare();const pending=f.delivery.confirm(review);
 await assert.rejects(f.delivery.confirm(review));assert.equal(f.delivery.cancel(),false);f.draft.update({summary:"Changed"});resolve(true);
 assert.equal((await pending).status,"stale");assert.equal(f.calls.length,0);
});
test("ambiguous transport failure locks session against retry",async()=>{
 const f=fixture({send:async()=>{throw Error("timeout");}});const r=f.prepare();const result=await f.delivery.confirm(r);
 assert.equal(result.status,"uncertain");assert.equal(result.reference,undefined);assert.throws(()=>f.prepare());assert.equal(f.delivery.cancel(),false);assert.equal(f.draft.read().summary,"Synthetic bug");
});
test("wrong receipt identifiers, missing proof and verifier errors never claim success",async()=>{
 for(const overrides of [{send:async()=>({requestId:"wrong",destinationId:"private-support",status:"accepted",reference:"receipt-1"})},{verifyReceipt:async()=>false},{verifyReceipt:async()=>{throw Error("bad");}}]){
 const f=fixture(overrides);const result=await f.delivery.confirm(f.prepare());assert.equal(result.status,"uncertain");assert.equal(result.reference,undefined);assert.throws(()=>f.prepare());}
});
test("duplicate request identifiers rejected even after cancellation",()=>{
 const f=fixture({createRequestId:()=>"fixed"});f.prepare();f.delivery.cancel();assert.throws(()=>f.prepare());
});
