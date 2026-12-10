import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {gitBlobSha} from "../scripts/consumer-conformance.mjs";
import {inspectConsumerRun,verifyConsumerRun,verifyConsumerRunDigest,consumerReceiptBytes} from "../scripts/consumer-run-evidence.mjs";
const bytes=o=>Buffer.from(JSON.stringify(o));
function fixture(layout="calendar"){
  const harnessBytes=Buffer.from("// test fixture only");
  const engines=["chromium","firefox","webkit"];
  const c={id:"test-consumer",repository:"GoreeCloud/test",sourceSha:"a".repeat(40),harness:{path:"test/render.mjs",blobSha:gitBlobSha(harnessBytes)},layout,widths:[390],engines,variants:layout==="calendar"?["light"]:["reader"],states:layout==="calendar"?["month"]:["rows"],suites:[{file:"extra",prefix:"extra-",cases:["one","two"],captures:["one"]}]};
  const engineFiles=new Map();
  // Deliberate header-only synthetic byte fixture: the helper checks header and hash, not PNG decoding.
  function png(){const b=Buffer.alloc(11000);Buffer.from("89504e470d0a1a0a","hex").copy(b);b.writeUInt32BE(13,8);b.write("IHDR",12);b.writeUInt32BE(390,16);b.writeUInt32BE(900,20);return b;}
  for(const engine of engines){
    const row={engine,width:390,viewport:390,documentWidth:390,state:c.states[0],...(layout==="calendar"?{colorScheme:"light",panels:[{radius:"0px",border:"1px"}],targets:[{kind:"agenda",height:44}]}:{scope:"reader",panels:["0px"],stats:["0px"],status:"Verified scope",disconnect:true})};
    engineFiles.set(engine,new Map([[engine+".json",bytes([row])],[engine+"-extra.json",bytes([{scenario:"one",result:"passed"},{scenario:"two",result:"passed"}])],[engine+"-390-"+c.variants[0]+"-"+c.states[0]+".png",png()],[engine+"-extra-one.png",png()]]));
  }
  return {registryBytes:bytes({schema:"gc.consumer-run-contracts.v1",contracts:[c]}),contractId:c.id,repository:c.repository,sourceSha:c.sourceSha,harnessBytes,engineFiles};
}
const modify=(input,file,fn)=>{const m=input.engineFiles.get("chromium");const j=JSON.parse(m.get(file));fn(j);m.set(file,bytes(j));};
test("both adapters bind exact scenario coverage and receipts without visual acceptance",()=>{
 for(const layout of ["calendar","database"]){
  const input=fixture(layout),r=inspectConsumerRun(input);
  assert.equal(r.regressionCases,9);assert.equal(r.screenshotCount,6);assert.equal(r.resultFiles,6);
  assert.equal(r.acceptance,"not-assessed");assert.equal(r.signed,false);assert.equal(r.visualReviewRequired,true);
  assert.deepEqual(verifyConsumerRun(input,r),r);
 }
});
test("reject wrong repository, revision, harness and missing engine",()=>{
 for(const change of [i=>i.repository="GoreeCloud/other",i=>i.sourceSha="b".repeat(40),i=>i.harnessBytes=Buffer.from("tampered"),i=>i.engineFiles.delete("webkit")]){
  const input=fixture();change(input);assert.throws(()=>inspectConsumerRun(input));
 }
});
test("reject missing and unexpected assets, wrong PNG width and malformed header",()=>{
 for(const change of [m=>m.delete("chromium-extra-one.png"),m=>m.set("extra.png",Buffer.alloc(11000)),m=>m.get("chromium-extra-one.png").writeUInt32BE(320,16),m=>m.get("chromium-extra-one.png").fill(0,0,8)]){
  const input=fixture();change(input.engineFiles.get("chromium"));assert.throws(()=>inspectConsumerRun(input));
 }
});
test("reject missing, duplicated, unsuccessful and unexpected cases",()=>{
 for(const change of [j=>j.pop(),j=>j[1].scenario="one",j=>j[1].result="failed",j=>j[1].scenario="other",j=>j[0].visualApproval=true]){
  const input=fixture();modify(input,"chromium-extra.json",change);assert.throws(()=>inspectConsumerRun(input));
 }
});
test("reject duplicate layout rows, document overflow, panels and inaccessible targets",()=>{
 for(const change of [j=>j.push(j[0]),j=>j[0].documentWidth=898,j=>j[0].engine="webkit",j=>j[0].panels[0].radius="18px",j=>j[0].targets[0].height=16]){
  const input=fixture();modify(input,"chromium.json",change);assert.throws(()=>inspectConsumerRun(input));
 }
 const input=fixture("database");modify(input,"chromium.json",j=>j[0].disconnect=false);assert.throws(()=>inspectConsumerRun(input));
});
test("a trusted prior receipt detects changed bytes even when the header and matrix still pass",()=>{
 const input=fixture(),r=inspectConsumerRun(input);
 input.engineFiles.get("chromium").get("chromium-extra-one.png")[500]=1;
 assert.doesNotThrow(()=>inspectConsumerRun(input));
 assert.throws(()=>verifyConsumerRun(input,r),/Receipt mismatch/);
});
test("reject modified receipt including false visual approval and stale contract",()=>{
 for(const change of [r=>r.acceptance="pass",r=>r.signed=true,r=>r.sourceSha="b".repeat(40),r=>r.registrySha256="0".repeat(64)]){
  const input=fixture(),r=inspectConsumerRun(input);change(r);assert.throws(()=>verifyConsumerRun(input,r));
 }
});

test("independently retained receipt digest detects altered evidence and invalid anchors",()=>{
 const input=fixture(),receipt=inspectConsumerRun(input),hash=createHash("sha256").update(consumerReceiptBytes(receipt)).digest("hex");
 assert.deepEqual(verifyConsumerRunDigest(input,hash),receipt);
 assert.throws(()=>verifyConsumerRunDigest(input,"not-a-digest"),/Invalid expected receipt digest/);
 modify(input,"chromium-extra.json",j=>j.reverse());
 assert.doesNotThrow(()=>inspectConsumerRun(input));
 assert.throws(()=>verifyConsumerRunDigest(input,hash),/Receipt digest mismatch/);
});
