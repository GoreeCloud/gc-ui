import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readPinnedExecution,compareExecution} from "../scripts/verify-consumer-execution.mjs";
import {consumerReceiptBytes} from "../scripts/consumer-run-evidence.mjs";
const hash=b=>createHash("sha256").update(b).digest("hex");
const bytes=j=>Buffer.from(JSON.stringify(j));
function fixture(calendar=false){
 const contractId=calendar?"calendar-web-phase10":"database-web-phase15",repository=calendar?"GoreeCloud/calendar":"GoreeCloud/database",sourceSha="a".repeat(40),engines=["chromium","firefox","webkit"];
 const inputBytes=bytes({test:"inert input"});
 const registryBytes=bytes({schema:"gc.consumer-run-contracts.v1",contracts:[{id:contractId,repository,sourceSha,harness:{path:"scripts/render.mjs",blobSha:"b".repeat(40)},layout:calendar?"calendar":"database",widths:[390],engines,variants:["light"],states:["month"],suites:[]}]});
 const sources=[{path:"source.js",sha256:"c".repeat(64)}],build=[{path:"index.html",sha256:"d".repeat(64)}];
 const consumerReceipt={contractId,repository,sourceSha,regressionCases:3,screenshotCount:3,resultFiles:3};
 const j={schema:"gc.consumer-execution-receipt.v1",contractId,repository,sourceSha,provenance:"local-execution-observed",signed:false,acceptance:"not-assessed",inputManifestSha256:hash(inputBytes),registrySha256:hash(registryBytes),consumerReceiptSha256:hash(consumerReceiptBytes(consumerReceipt)),sources,build,steps:(calendar?["vite",...engines]:["typescript","vite",...engines]).map(label=>({label,exitCode:0})),regressionCases:3,screenshotCount:3,resultFiles:3};
 return {j,inputBytes,registryBytes,sources,build,consumerReceipt};
}
test("both execution receipt adapters compare retained evidence without granting acceptance",()=>{
 for(const cal of [true,false]){
  const f=fixture(cal),b=bytes(f.j),j=readPinnedExecution(b,hash(b));
  assert.equal(compareExecution(j,f).verification,"retained-bytes-matched");
  assert.equal(compareExecution(j,f).acceptance,"not-assessed");
 }
});
test("reject altered digest, false approval, signed claim and unexpected steps",()=>{
 const f=fixture(),b=bytes(f.j);assert.throws(()=>readPinnedExecution(b,"0".repeat(64)),/digest mismatch/);
 for(const change of [j=>j.acceptance="pass",j=>j.signed=true,j=>j.steps[0].exitCode=1,j=>j.steps.reverse()]){
  const j=structuredClone(f.j);change(j);const b=bytes(j);assert.throws(()=>readPinnedExecution(b,hash(b)),/Unsupported|Unexpected/);
 }
});
test("reject changed manifest, source, build, receipt and coverage",()=>{
 for(const change of [f=>f.inputBytes=bytes({changed:true}),f=>f.sources=[],f=>f.build=[],f=>f.consumerReceipt={...f.consumerReceipt,resultFiles:9},f=>f.j.regressionCases=9]){
  const f=fixture();change(f);assert.throws(()=>compareExecution(f.j,f),/mismatch|changed/);
 }
});
