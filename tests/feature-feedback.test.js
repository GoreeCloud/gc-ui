import test from "node:test";
import assert from "node:assert/strict";
import {createHash,randomUUID} from "node:crypto";
import {createSupportDraft} from "../lab/support-draft.js";
import {checkReport} from "../lab/support/report.mjs";
import {createPrivateSupportDelivery} from "../lab/private-support-delivery.js";
const kinds=["feature-request","feedback"];
function ready(kind){const draft=createSupportDraft(kind);draft.update({summary:"Synthetic "+kind,description:"Synthetic description"});return draft;}
test("both kinds have small immutable reports",()=>{
 for(const kind of kinds){const draft=ready(kind),p=draft.preview();assert.equal(p.schemaVersion,3);assert.equal(p.kind,kind);assert.deepEqual(Object.keys(p.fields),["summary","description"]);assert.deepEqual(p.context,{});assert.ok(!("destination" in p));assert.ok(Object.isFrozen(p.fields));assert.deepEqual(checkReport(JSON.parse(JSON.stringify(p))),p);}
});
test("unrecognized kinds and mismatched versions rejected",()=>{
 for(const kind of ["security","",null,"Feedback"])assert.throws(()=>createSupportDraft(kind));for(const kind of kinds){const p=ready(kind).preview();for(const change of [{schemaVersion:1},{schemaVersion:2},{destination:"public"},{kind:"unknown"}])assert.throws(()=>checkReport({...p,...change}));}
});
test("new kinds reject troubleshooting data, attachments and extra fields atomically",()=>{
 for(const kind of kinds){const d=ready(kind),p=d.preview();for(const field of ["reproduction","expected","observed","attachment","logs"])assert.throws(()=>d.update({[field]:"x"}));assert.throws(()=>d.updateContext({connection:"offline"}));assert.throws(()=>d.updateContext({connection:""}));assert.ok(d.isCurrentPreview(p));assert.throws(()=>checkReport({...p,context:{connection:"offline"}}));assert.throws(()=>checkReport({...p,fields:{...p.fields,reproduction:""}}));}
});
test("edits, cancel, cross-kind and forged previews invalidate handoff",()=>{
 for(const kind of kinds){const d=ready(kind),p=d.preview();assert.throws(()=>d.takeReviewedReport(ready(kind==="feedback"?"feature-request":"feedback").preview()));assert.throws(()=>d.takeReviewedReport({...p}));d.update({description:"Edited"});assert.throws(()=>d.takeReviewedReport(p));const next=d.preview();d.cancelPreview();assert.throws(()=>d.takeReviewedReport(next));}
});
test("required fields, bounded text and clear reuse",()=>{
 for(const kind of kinds){const d=createSupportDraft(kind);assert.throws(()=>d.preview());d.update({summary:"s",description:"x".repeat(8000)});assert.throws(()=>d.update({description:"x".repeat(8001)}));assert.equal(d.preview().fields.description.length,8000);d.clear();assert.ok(Object.values(d.read()).every(v=>v===""));}
});
function delivery(kind,overrides={}){const draft=ready(kind),calls=[];const controller=createPrivateSupportDelivery({draft,destination:{id:"private-feedback",label:"Private feedback",visibility:"private",kinds},digest:async body=>createHash("sha256").update(body).digest("hex"),lookup:async()=>{throw Error("not asked");},createRequestId:()=>randomUUID(),authorize:async e=>{calls.push("authorize");return e.report.kind===kind;},send:async(e,o)=>{calls.push(e);return {requestId:e.requestId,destinationId:e.destination.id,status:"accepted",reference:"synthetic-receipt",sha256:o.sha256,receivedAt:"2026-12-26T15:42:07Z"};},verifyReceipt:async()=>true,...overrides});return {draft,calls,controller};}
test("same private transport passes exact reviewed category and content",async()=>{
 for(const kind of kinds){const f=delivery(kind),r=f.controller.prepare(f.draft.preview());assert.deepEqual(f.calls,[]);assert.equal((await f.controller.confirm(r)).status,"accepted");assert.strictEqual(f.calls[1],r);assert.equal(r.report.kind,kind);assert.throws(()=>f.controller.prepare(f.draft.preview()));}
});
test("authorization denial and unverified receipt are not successful delivery",async()=>{
 for(const kind of kinds){const a=delivery(kind,{authorize:async()=>false});assert.equal((await a.controller.confirm(a.controller.prepare(a.draft.preview()))).status,"denied");assert.equal(a.calls.length,0);const b=delivery(kind,{verifyReceipt:async()=>false});assert.equal((await b.controller.confirm(b.controller.prepare(b.draft.preview()))).status,"uncertain");assert.throws(()=>b.controller.prepare(b.draft.preview()));}
});
