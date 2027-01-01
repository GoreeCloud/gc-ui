import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {encodeReport} from "../lab/support/report.mjs";
import {createSupportDraft} from "../lab/support-draft.js";
import {createPrivateSupportDelivery} from "../lab/private-support-delivery.js";
const sha=body=>createHash("sha256").update(body,"utf8").digest("hex");
const numbered=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const receiptFor=(envelope,outgoing,change={})=>({requestId:envelope.requestId,destinationId:envelope.destination.id,status:"accepted",reference:"1042",sha256:outgoing.sha256,receivedAt:"2026-12-26T15:42:07Z",...change});
const where={id:"private-support",label:"Private support",visibility:"private",kinds:["bug-report","help-request"]};
function fixture(overrides={},kind="bug-report"){
 const draft=createSupportDraft(kind);draft.update({summary:"Synthetic bug",description:"Synthetic description"});
 const calls=[];let seq=0;
 const host={draft,destination:{...where},createRequestId:()=>numbered(++seq),digest:async body=>sha(body),
  authorize:async envelope=>{calls.push(["authorize",envelope]);return true;},
  send:async(envelope,outgoing)=>{calls.push(["send",envelope,outgoing]);return receiptFor(envelope,outgoing);},
  lookup:async(requestId,destinationId)=>{calls.push(["lookup",requestId,destinationId]);return {requestId,destinationId,status:"unknown"};},
  verifyReceipt:async(receipt,envelope)=>{calls.push(["verify",receipt,envelope]);return true;},...overrides};
 const delivery=createPrivateSupportDelivery(host);
 const prepare=()=>delivery.prepare(draft.preview());
 return {draft,delivery,calls,prepare,host};
}
test("preview is local and only exact confirmed reviewed payload is handed off",async()=>{
 const f=fixture();const review=f.prepare();assert.equal(f.calls.length,0);
 assert.ok(Object.isFrozen(review)&&Object.isFrozen(review.report.fields));
 await assert.rejects(f.delivery.confirm({...review}));assert.equal(f.calls.length,0);
 const result=await f.delivery.confirm(review);assert.equal(result.status,"accepted");assert.equal(result.reference,"1042");assert.equal(result.receivedAt,"2026-12-26T15:42:07Z");
 const sent=f.calls[1][2];assert.equal(sent.body,encodeReport(review.report));assert.equal(sent.sha256,sha(sent.body));assert.ok(Object.isFrozen(sent));
 assert.equal(f.calls[1][1],review);assert.deepEqual(f.calls.map(x=>x[0]),["authorize","send","verify"]);
 await assert.rejects(f.delivery.confirm(review));assert.throws(()=>f.prepare());
});
test("private destination only; copy is immutable",()=>{
 assert.throws(()=>fixture({destination:{...where,visibility:"public"}}));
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
 for(const overrides of [{send:async(e,o)=>receiptFor(e,o,{requestId:numbered(99)})},{send:async(e,o)=>receiptFor(e,o,{sha256:sha("other")})},{send:async(e,o)=>receiptFor(e,o,{destinationId:"public"})},{send:async(e,o)=>receiptFor(e,o,{reference:""})},{send:async()=>undefined},{verifyReceipt:async()=>false},{verifyReceipt:async()=>{throw Error("bad");}}]){
 const f=fixture(overrides);const result=await f.delivery.confirm(f.prepare());assert.equal(result.status,"uncertain");assert.equal(result.reference,undefined);assert.throws(()=>f.prepare());}
});
test("duplicate request identifiers rejected even after cancellation",()=>{
 const f=fixture({createRequestId:()=>numbered(7)});f.prepare();f.delivery.cancel();assert.throws(()=>f.prepare());
});
test("request numbers that could be guessed or reused by accident are refused",()=>{
 for(const n of ["1","request-1","",null,numbered(1).toUpperCase().replace("8000","ABCD")])assert.throws(()=>fixture({createRequestId:()=>n}).prepare());
});
test("a private security report goes only where it is named",()=>{
 assert.throws(()=>fixture({},"security-report").prepare(),/does not accept/);
 assert.equal(fixture({destination:{...where,kinds:["security-report"]}},"security-report").prepare().report.kind,"security-report");
 for(const kinds of [[],["spam"],"bug-report",undefined])assert.throws(()=>fixture({destination:{...where,kinds}}));
});
const broken=(answers={})=>{let sends=0;const f=fixture({send:async(e,o)=>{f.calls.push(["send",e,o]);if(++sends===1)throw Error("connection lost");return receiptFor(e,o);},...answers});return f;};
const names=f=>f.calls.map(x=>x[0]);
test("after a broken connection it asks first, and finds what had arrived without sending again",async()=>{
 const f=broken({lookup:async()=>receiptFor({requestId:numbered(1),destination:where},f.calls.find(x=>x[0]==="send")[2])});
 assert.equal((await f.delivery.confirm(f.prepare())).status,"uncertain");await assert.rejects(f.delivery.resend());
 const result=await f.delivery.check();assert.equal(result.status,"accepted");assert.equal(result.reference,"1042");
 assert.equal(names(f).filter(n=>n==="send").length,1);await assert.rejects(f.delivery.resend());await assert.rejects(f.delivery.check());
});
test("only what never arrived is sent again, with the same number and the same bytes",async()=>{
 const f=broken();await f.delivery.confirm(f.prepare());f.draft.update({description:"Edited afterwards"});
 assert.equal((await f.delivery.check()).status,"not-stored");assert.equal((await f.delivery.resend()).status,"accepted");
 assert.deepEqual(names(f),["authorize","send","lookup","authorize","send","verify"]);const [a,b]=f.calls.filter(x=>x[0]==="send");assert.strictEqual(a[1],b[1]);assert.strictEqual(a[2],b[2]);
});
test("an answer that is not clear keeps the result unclear and sends nothing",async()=>{
 for(const lookup of [async()=>{throw Error("offline");},async()=>null,async()=>"<html>",async()=>({status:"unknown"}),async(requestId)=>({requestId,destinationId:"public",status:"unknown"}),async(_,destinationId)=>({requestId:numbered(5),destinationId,status:"unknown"}),
  async(requestId,destinationId)=>({requestId,destinationId,status:"accepted",reference:"9",sha256:sha("somebody else"),receivedAt:"2026-12-26T15:42:07Z"})]){
  const f=broken({lookup});await f.delivery.confirm(f.prepare());assert.equal((await f.delivery.check()).status,"uncertain");await assert.rejects(f.delivery.resend());assert.equal(names(f).filter(n=>n==="send").length,1);}
});
test("two checks or two resends at once are one",async()=>{
 const f=broken();await f.delivery.confirm(f.prepare());const refused=p=>p.then(()=>false,()=>true);
 assert.deepEqual((await Promise.all([f.delivery.check(),refused(f.delivery.check()),refused(f.delivery.resend())])).slice(1),[true,true]);
 const [again,...others]=await Promise.all([f.delivery.resend(),refused(f.delivery.resend()),refused(f.delivery.check())]);assert.equal(again.status,"accepted");assert.deepEqual(others,[true,true]);assert.equal(names(f).filter(n=>n==="send").length,2);
});
test("a sign-in that ended stops the second try, and it can go on later",async()=>{
 let allowed=true;const f=broken({authorize:async()=>allowed});await f.delivery.confirm(f.prepare());await f.delivery.check();allowed=false;
 const no=await f.delivery.resend();assert.equal(no.status,"not-stored");assert.equal(no.denied,true);assert.equal(names(f).filter(n=>n==="send").length,1);allowed=true;assert.equal((await f.delivery.resend()).status,"accepted");
});
test("the request is kept before anything is sent, or nothing is sent",async()=>{
 const order=[];const f=fixture({remember:async o=>{order.push("remember");assert.equal(sha(o.body),o.sha256);return true;},send:async(e,o)=>{order.push("send");return receiptFor(e,o);}});
 assert.equal((await f.delivery.confirm(f.prepare())).status,"accepted");assert.deepEqual(order,["remember","send"]);
 for(const change of [{remember:async()=>false},{remember:async()=>{throw Error("disk full");}},{digest:async()=>"short"},{digest:async()=>{throw Error("none");}}]){
  const g=fixture(change);assert.equal((await g.delivery.confirm(g.prepare())).status,"not-kept");assert.ok(!names(g).includes("send"));g.prepare();}
});
test("an edit before the confirmation counts is never kept for later",async()=>{
 let kept=0,go;const f=fixture({digest:body=>new Promise(r=>{go=()=>r(sha(body));}),remember:async()=>{kept+=1;return true;}});const pending=f.delivery.confirm(f.prepare());
 await new Promise(setImmediate);f.draft.update({description:"Changed my mind"});go();assert.equal((await pending).status,"stale");assert.equal(kept,0);assert.ok(!names(f).includes("send"));
});
test("after a restart the kept request is asked about first and ends as one ticket",async()=>{
 let kept;const f=broken({remember:async o=>{kept=JSON.parse(JSON.stringify(o));return true;}});await f.delivery.confirm(f.prepare());
 const calls=[];const host={destination:where,authorize:async()=>true,digest:async b=>sha(b),lookup:async(requestId,destinationId)=>{calls.push("lookup");return {requestId,destinationId,status:"unknown"};},send:async(e,o)=>{calls.push(o);return receiptFor(e,o);},verifyReceipt:async()=>true};
 const later=createPrivateSupportDelivery({...host,resume:kept});assert.deepEqual(later.read(),{status:"uncertain",requestId:kept.requestId});assert.equal(later.cancel(),false);assert.throws(()=>later.prepare({}));await assert.rejects(later.resend());
 await later.check();assert.equal((await later.resend()).status,"accepted");assert.equal(calls[0],"lookup");assert.deepEqual(calls[1],kept);
 for(const change of [{destinationId:"other"},{requestId:"1"},{sha256:"x"},{body:kept.body+" "},{body:"{}"},{body:"no"},{extra:1}])assert.throws(()=>createPrivateSupportDelivery({...host,resume:{...kept,...change}}));
});
