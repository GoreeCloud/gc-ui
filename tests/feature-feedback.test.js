import test from "node:test";
import assert from "node:assert/strict";
import {createSupportDraft,validateSupportReportEnvelope} from "../src/support-draft.js";
import {createPrivateSupportDelivery} from "../lab/private-support-delivery.js";
const kinds=["feature-request","feedback"];
function ready(kind){const draft=createSupportDraft(kind);draft.update({summary:"Synthetic "+kind,description:"Synthetic description"});return draft;}
test("both new kinds have version 2 minimal immutable envelopes; bug version unchanged",()=>{
 for(const kind of kinds){const draft=ready(kind),p=draft.preview();assert.equal(p.schemaVersion,2);assert.equal(p.kind,kind);assert.deepEqual(Object.keys(p.fields),["summary","description"]);assert.deepEqual(p.context,{});assert.equal(p.destination,null);assert.ok(Object.isFrozen(p.fields));assert.deepEqual(validateSupportReportEnvelope(JSON.parse(JSON.stringify(p))),p);}
 assert.equal(ready("bug-report").preview().schemaVersion,1);
});
test("unrecognized kinds and mismatched versions rejected",()=>{
 assert.throws(()=>createSupportDraft("security-report"));for(const kind of kinds){const p=ready(kind).preview();for(const change of [{schemaVersion:1},{kind:"bug-report"},{destination:"public"},{kind:"unknown"}])assert.throws(()=>validateSupportReportEnvelope({...p,...change}));}
});
test("new kinds reject troubleshooting data, attachments and extra fields atomically",()=>{
 for(const kind of kinds){const d=ready(kind),p=d.preview();for(const field of ["reproduction","expected","observed","attachment","logs"])assert.throws(()=>d.update({[field]:"x"}));assert.throws(()=>d.updateContext({connection:"Offline"}));assert.throws(()=>d.updateContext({connection:""}));assert.ok(d.isCurrentPreview(p));assert.throws(()=>validateSupportReportEnvelope({...p,context:{connection:"Offline"}}));assert.throws(()=>validateSupportReportEnvelope({...p,fields:{...p.fields,reproduction:""}}));}
});
test("edits, cancel, cross-kind and forged previews invalidate handoff",()=>{
 for(const kind of kinds){const d=ready(kind),p=d.preview();assert.throws(()=>d.takeReviewedReport(ready(kind==="feedback"?"feature-request":"feedback").preview()));assert.throws(()=>d.takeReviewedReport({...p}));d.update({description:"Edited"});assert.throws(()=>d.takeReviewedReport(p));const next=d.preview();d.cancelPreview();assert.throws(()=>d.takeReviewedReport(next));}
});
test("required fields, bounded text and clear reuse",()=>{
 for(const kind of kinds){const d=createSupportDraft(kind);assert.throws(()=>d.preview());d.update({summary:"s",description:"x".repeat(8000)});assert.throws(()=>d.update({description:"x".repeat(8001)}));assert.equal(d.preview().fields.description.length,8000);d.clear();assert.deepEqual(d.read(),{summary:"",description:""});}
});
function delivery(kind,overrides={}){const draft=ready(kind),calls=[];const controller=createPrivateSupportDelivery({draft,destination:{id:"private-feedback",label:"Private feedback",visibility:"private"},createRequestId:()=>"synthetic-request",authorize:async e=>{calls.push("authorize");return e.report.kind===kind;},send:async e=>{calls.push(e);return {requestId:e.requestId,destinationId:e.destination.id,status:"accepted",reference:"synthetic-receipt"};},verifyReceipt:async()=>true,...overrides});return {draft,calls,controller};}
test("same private transport passes exact reviewed category and content",async()=>{
 for(const kind of kinds){const f=delivery(kind),r=f.controller.prepare(f.draft.preview());assert.deepEqual(f.calls,[]);assert.equal((await f.controller.confirm(r)).status,"accepted");assert.strictEqual(f.calls[1],r);assert.equal(r.report.kind,kind);assert.throws(()=>f.controller.prepare(f.draft.preview()));}
});
test("authorization denial and unverified receipt are not successful delivery",async()=>{
 for(const kind of kinds){const a=delivery(kind,{authorize:async()=>false});assert.equal((await a.controller.confirm(a.controller.prepare(a.draft.preview()))).status,"denied");assert.equal(a.calls.length,0);const b=delivery(kind,{verifyReceipt:async()=>false});assert.equal((await b.controller.confirm(b.controller.prepare(b.draft.preview()))).status,"uncertain");assert.throws(()=>b.controller.prepare(b.draft.preview()));}
});
