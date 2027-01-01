import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {checkReceipt,checkReport,encodeReport,EVIDENCE_KINDS,isUnknownRequest,REPORT_BYTES,REPORT_KINDS} from "../lab/support/report.mjs";
import {createSupportDraft} from "../lab/support-draft.js";
const file=name=>readFileSync(new URL("../lab/support/"+name,import.meta.url),"utf8");
const long=v=>Array.isArray(v)?v.map(long):v&&typeof v==="object"?("repeat" in v?v.repeat.repeat(v.times):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,long(x)]))):v;
const examples=long(JSON.parse(file("examples.json")));
const sha=t=>createHash("sha256").update(t,"utf8").digest("hex");
test("every example that is right gives exactly the agreed bytes",()=>{
 assert.ok(examples.accepted.length>=11);assert.deepEqual([...new Set(examples.accepted.map(e=>e.report.kind))].sort(),[...REPORT_KINDS].sort());
 for(const {name,report,body,sha256} of examples.accepted){const text=encodeReport(report);if(body!==undefined)assert.equal(text,body,name);assert.equal(sha(text),sha256,name);assert.ok(Buffer.byteLength(text)<=REPORT_BYTES,name);assert.equal(encodeReport(JSON.parse(text)),text,name);}
});
test("every example that is wrong is refused",()=>{assert.ok(examples.refused.length>=58);for(const {name,report} of examples.refused)assert.throws(()=>encodeReport(report),TypeError,name);});
test("only a receipt for exactly this request, place and report counts",()=>{
 const {requestId,destinationId,sha256,accepted,refused}=examples.receipts;
 for(const r of accepted)assert.deepEqual(checkReceipt(r,requestId,destinationId,sha256),r);
 for(const {name,receipt} of refused)assert.throws(()=>checkReceipt(receipt,requestId,destinationId,sha256),TypeError,name);
 assert.throws(()=>checkReceipt({...accepted[0],requestId:"1"},"1",destinationId,sha256),TypeError);
 assert.ok(isUnknownRequest({requestId,destinationId,status:"unknown"},requestId,destinationId));
 for(const bad of [null,"",{},{status:"unknown"},{requestId,destinationId,status:"accepted"},{requestId,destinationId,status:"unknown",more:1},accepted[0]])assert.equal(isUnknownRequest(bad,requestId,destinationId),false);
});
test("reports are frozen to the last entry, and accessors are never run",()=>{
 const full=checkReport(examples.accepted[1].report);const frozen=v=>v===null||typeof v!=="object"||(Object.isFrozen(v)&&Object.values(v).every(frozen));assert.ok(frozen(full));
 let ran=false;const trap={get description(){ran=true;return "x";}};assert.throws(()=>checkReport({...examples.accepted[0].report,fields:trap}),TypeError);
 const steps=["tap"];Object.defineProperty(steps,0,{get(){ran=true;return "tap";},enumerable:true});assert.throws(()=>checkReport({...examples.accepted[1].report,steps}),TypeError);assert.equal(ran,false);
 assert.throws(()=>checkReport({...examples.accepted[1].report,steps:new Array(3)}),TypeError);
});
test("details start empty, revoke the review and are checked before they count",()=>{
 const draft=createSupportDraft();draft.update({description:"Synthetic"});assert.deepEqual(draft.readDetails(),{product:null,device:null,steps:[],evidence:[]});
 const picture={kind:"picture",type:"image/png",size:5,sha256:sha("a")},first=draft.preview();draft.updateDetails({product:"drive",evidence:[picture]});assert.equal(draft.isCurrentPreview(first),false);
 const second=draft.preview();assert.deepEqual(second.evidence,[picture]);for(const bad of [{logs:"x"},{evidence:[{...picture,name:"IMG.png"}]},{steps:["my password"]},{device:{serial:"x"}},null])assert.throws(()=>draft.updateDetails(bad),TypeError);
 assert.ok(draft.isCurrentPreview(second));picture.size=6;assert.equal(draft.preview().evidence[0].size,5);draft.updateDetails({evidence:[]});assert.deepEqual(draft.preview().evidence,[]);draft.clear();assert.equal(draft.readDetails().product,null);
});
test("line ends from any system become the same bytes",()=>{const d=createSupportDraft();d.update({description:"a\r\nb\rc"});assert.equal(d.preview().fields.description,"a\nb\nc");});
test("what can run something or grows without end is no evidence",()=>{const types=Object.values(EVIDENCE_KINDS).flatMap(k=>k.types);assert.deepEqual(types,["image/png","image/jpeg","image/webp","text/plain"]);});
test("the shared file stays within what Qt Quick understands, and reaches for nothing",()=>{
 const code=file("report.mjs").replace(/\/\/.*|\/\*[\s\S]*?\*\//g,"");
 for(const newer of [/\?\?/,/\?\./,/\{\s*\.\.\./,/\basync\b|\bawait\b/,/Object\.(entries|values|fromEntries|hasOwn)\b/,/catch\s*\{/,/padStart|padEnd|matchAll|replaceAll|\.flat\b/,/\(\?<|\/[a-z]*[usvdy][a-z]*\.test/,/\b\d+n\b/])assert.doesNotMatch(code,newer);
 assert.doesNotMatch(code,/\b(import|fetch|XMLHttpRequest|localStorage|indexedDB|navigator|document|window|process|require|eval|Function)\b/);
});
