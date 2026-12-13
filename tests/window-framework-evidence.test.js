import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { REQUIRED_GATES } from "../native/window-framework/consumer-registration.mjs";
import { EVIDENCE_LIMITS, verifyConsumerEvidenceBundle } from "../native/window-framework/consumer-evidence.mjs";
const hash=b=>createHash("sha256").update(b).digest("hex");
const fixture=()=>{
 const bundle={artifact:Buffer.from("synthetic artifact"),evidence:Object.fromEntries(REQUIRED_GATES.map(k=>[k,Buffer.from("synthetic evidence: "+k)]))};
 const record={version:1,consumerId:"files",repository:"GoreeCloud/fixture",sourceCommit:"a".repeat(40),frameworkCommit:"b".repeat(40),
 artifactSha256:hash(bundle.artifact),platform:"linux-x64",adapter:"qt-quick",adapterVersion:"6.12.0",profileVersion:1,
 evidence:Object.fromEntries(REQUIRED_GATES.map(k=>[k,hash(bundle.evidence[k])]))};
 const text=JSON.stringify(record);
 const expected={consumerId:record.consumerId,repository:record.repository,sourceCommit:record.sourceCommit,frameworkCommit:record.frameworkCommit,
 artifactSha256:record.artifactSha256,registrationSha256:hash(text)};
 return {text,expected,bundle,record};
};
test("all eight evidence byte digests and artifact match without enrollment",()=>{
 const {text,expected,bundle}=fixture(), r=verifyConsumerEvidenceBundle(text,expected,bundle);
 assert.equal(r.status,"evidence-bytes-matched");
 assert.equal(r.artifactMatched,true);
 assert.deepEqual(r.gates,REQUIRED_GATES.map(id=>({id,matched:true})));
 assert.equal(r.productionAuthorized,false);
 assert(Object.isFrozen(r)); assert(Object.isFrozen(r.gates)); assert(Object.isFrozen(r.gates[0]));
});
test("artifact substitution and every gate substitution are detected independently",()=>{
 let {text,expected,bundle}=fixture();
 bundle.artifact=Buffer.from("different artifact");
 let r=verifyConsumerEvidenceBundle(text,expected,bundle);
 assert.equal(r.status,"evidence-byte-mismatch"); assert.equal(r.artifactMatched,false);
 assert(r.gates.every(g=>g.matched)); assert.equal(r.productionAuthorized,false);
 for(const id of REQUIRED_GATES){
  ({text,expected,bundle}=fixture());
  bundle.evidence[id]=Buffer.from("substitution");
  r=verifyConsumerEvidenceBundle(text,expected,bundle);
  assert.equal(r.status,"evidence-byte-mismatch");
  assert.equal(r.artifactMatched,true);
  assert.deepEqual(r.gates.filter(g=>!g.matched),[{id,matched:false}]);
 }
});
test("missing or extra bundle fields and review records fail closed",()=>{
 const {text,expected,bundle}=fixture();
 assert.equal(verifyConsumerEvidenceBundle(text,undefined,bundle).status,"review-required");
 assert.equal(verifyConsumerEvidenceBundle(text,{...expected,consumerId:"index"},bundle).status,"identity-mismatch");
 assert.equal(verifyConsumerEvidenceBundle(text+" ",expected,bundle).status,"invalid-registration");
 for(const bad of [null,{...bundle,approved:true},{...bundle,evidence:{...bundle.evidence,extra:Buffer.from("x")}},{artifact:bundle.artifact,evidence:{}},{}]){
  assert.equal(verifyConsumerEvidenceBundle(text,expected,bad).status,"incomplete-bundle");
 }
});
test("reject empty oversized string or shared evidence bytes",()=>{
 for(const bad of [Buffer.alloc(0),Buffer.alloc(EVIDENCE_LIMITS.gateBytes+1),"raw evidence",new Uint8Array([1]),Buffer.from(new SharedArrayBuffer(16))]){
  const {text,expected,bundle}=fixture(); bundle.evidence.security=bad;
  assert.equal(verifyConsumerEvidenceBundle(text,expected,bundle).status,"invalid-bundle-bytes");
 }
 const {text,expected,bundle}=fixture();
 bundle.artifact=Buffer.alloc(0);
 assert.equal(verifyConsumerEvidenceBundle(text,expected,bundle).status,"invalid-bundle-bytes");
});
test("recomputed self-declared evidence digests cannot replace independent record",()=>{
 const {record,expected,bundle}=fixture();
 bundle.evidence.visual=Buffer.from("new claimed evidence"); record.evidence.visual=hash(bundle.evidence.visual);
 assert.equal(verifyConsumerEvidenceBundle(JSON.stringify(record),expected,bundle).status,"identity-mismatch");
});
