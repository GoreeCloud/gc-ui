import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { REQUIRED_GATES, parseConsumerRegistration, compareConsumerRegistration } from "../native/window-framework/consumer-registration.mjs";
const fixture = () => ({
 version:1,consumerId:"files",repository:"GoreeCloud/fixture",sourceCommit:"a".repeat(40),
 frameworkCommit:"b".repeat(40),artifactSha256:"c".repeat(64),platform:"linux-x64",
 adapter:"qt-quick",adapterVersion:"6.12.0",profileVersion:1,
 evidence:Object.fromEntries(REQUIRED_GATES.map((k,i)=>[k,(i+1).toString(16).repeat(64)]))
});
const encode = x => JSON.stringify(x);
const review = r => ({consumerId:r.consumerId,repository:r.repository,sourceCommit:r.sourceCommit,
 frameworkCommit:r.frameworkCommit,artifactSha256:r.artifactSha256,
 registrationSha256:createHash("sha256").update(encode(r),"utf8").digest("hex")});
test("canonical record and independent comparison never authorize production",()=>{
 const r=fixture(), text=encode(r), parsed=parseConsumerRegistration(text);
 assert.deepEqual(parsed,r);
 assert(Object.isFrozen(parsed)); assert(Object.isFrozen(parsed.evidence));
 assert.deepEqual(compareConsumerRegistration(text,review(r)),{status:"review-record-matched",productionAuthorized:false});
 assert.equal(compareConsumerRegistration(text,undefined).status,"review-required");
});
test("wrong consumer, repository, source, framework, artifact or review digest rejects comparison",()=>{
 const r=fixture(), text=encode(r);
 for (const k of Object.keys(review(r))) {
  const expected=review(r); expected[k]="wrong";
  assert.equal(compareConsumerRegistration(text,expected).productionAuthorized,false);
  assert.notEqual(compareConsumerRegistration(text,expected).status,"review-record-matched");
 }
});
test("changing one qualification evidence digest invalidates reviewed bytes",()=>{
 const r=fixture(), expected=review(r);
 r.evidence.rollback="f".repeat(64);
 assert.equal(compareConsumerRegistration(encode(r),expected).status,"identity-mismatch");
});
test("reject malformed, injected, oversized, noncanonical or ambiguous records",()=>{
 const r=fixture(), text=encode(r);
 for(const bad of [null, [], {}, " ".repeat(8193), text+" ", text.replace('"version":1','"version":1,"version":1'),
  text.replace('"version":1','"\\u0076ersion":1'),text.replace('"version":1','"version":1,"productionAuthorized":true'),
  encode({...r,consumerId:"../files"}),encode({...r,consumerId:"global"}),encode({...r,consumerId:"preview-files"}),
  encode({...r,consumerId:"window-studio-preview"}),encode({...r,repository:"Other/fixture"}),
  encode({...r,consumerId:"files\n"}),encode({...r,repository:"GoreeCloud/fixture\n"}),encode({...r,sourceCommit:"a".repeat(40)+"\n"}),encode({...r,sourceCommit:"0".repeat(40)}),encode({...r,artifactSha256:"0".repeat(64)}),
  encode({...r,adapterVersion:"6.11.0"}),encode({...r,platform:"windows"}),encode({...r,profileVersion:2}),
  encode({...r,evidence:{...r.evidence,build:true}}),encode({...r,evidence:{...r.evidence,extra:"a".repeat(64)}})]) {
  assert.throws(()=>parseConsumerRegistration(bad));
  assert.equal(compareConsumerRegistration(bad,review(r)).status,"invalid-registration");
 }
});
test("missing evidence or extra approval fields fail closed",()=>{
 const r=fixture();delete r.evidence.physicalDesktop;
 assert.throws(()=>parseConsumerRegistration(encode(r)));
 const valid=fixture();
 assert.equal(compareConsumerRegistration(encode(valid),{...review(valid),approved:true}).status,"review-required");
});
