import test from "node:test";
import assert from "node:assert/strict";
import {createHash,generateKeyPairSync,sign} from "node:crypto";
import {applicationCriteria} from "../scripts/application-assessment.mjs";
import {applicationReviewBytes,verifyApplicationProvenance as verify} from "../scripts/application-provenance.mjs";
const now=1796900000,policyId="synthetic-v1",keyId="synthetic-key";
const expectedBuild={repository:"GoreeCloud/example",platform:"web",sourceSha:"a".repeat(40),externalVersion:"1.0.0",internalVersion:"rev.2",buildId:"2",artifactSha256:"b".repeat(64)};
function fixture(){
  const {publicKey,privateKey}=generateKeyPairSync("ed25519");
  const evidenceBytes=new Map(),signedReviews=new Map();
  const report={schema:"gc.application-assessment.v1",build:{...expectedBuild},rows:[]};
  const trust=new Map([[keyId,{publicKey,repository:expectedBuild.repository,platform:"web",criteria:applicationCriteria.map(x=>x.id),allowExclusion:false,validFrom:now-100,validUntil:now+100,revoked:false}]]);
  const f={report,expectedBuild,trust,evidenceBytes,signedReviews,policyId,now,maxReviewAgeSeconds:60};
  f.resign=(row,reviewedAt=now-1)=>{
    const record={...row,build:{...expectedBuild}};
    const signature=sign(null,applicationReviewBytes(record,{keyId,reviewedAt,policyId}),privateKey).toString("base64");
    signedReviews.set(row.id,{record,keyId,reviewedAt,signature});
  };
  for(const {id} of applicationCriteria){
    const bytes=Buffer.from("synthetic evidence "+id);
    evidenceBytes.set(id,bytes);
    const row={id,status:"pass",evidenceSha256:createHash("sha256").update(bytes).digest("hex"),reason:null};
    report.rows.push(row);f.resign(row);
  }
  return f;
}
const run=f=>verify(f.report,f);
test("all 15 authenticated review signatures and evidence digests, no release approval",()=>{const r=run(fixture());assert.equal(r.verifiedSignedReviews,15);assert.equal(r.verifiedEvidenceDigests,15);assert.equal(r.provenanceGateSatisfied,true);assert.equal(r.releaseApproval,false);});
test("tampered evidence",()=>{const f=fixture();f.evidenceBytes.set("AS-01",Buffer.from("modified"));assert.throws(()=>run(f));});
test("forged signature and rogue reviewer",()=>{let f=fixture();f.signedReviews.get("AS-01").signature=Buffer.alloc(64).toString("base64");assert.throws(()=>run(f));f=fixture();f.trust.get(keyId).publicKey=generateKeyPairSync("ed25519").publicKey;assert.throws(()=>run(f));});
test("revoked, expired, future and stale reviews",()=>{for(const mutate of [f=>f.trust.get(keyId).revoked=true,f=>f.trust.get(keyId).validUntil=now-1,f=>f.resign(f.report.rows[0],now+1),f=>f.resign(f.report.rows[0],now-61)]){const f=fixture();mutate(f);assert.throws(()=>run(f));}});
test("repository, platform and criterion scope enforced",()=>{for(const mutate of [g=>g.repository="GoreeCloud/other",g=>g.platform="desktop",g=>g.criteria=g.criteria.slice(1)]){const f=fixture();mutate(f.trust.get(keyId));assert.throws(()=>run(f));}});
test("exclusion requires separate authority and signed reason",()=>{const f=fixture();const row=f.report.rows[0];Object.assign(row,{status:"not-applicable",reason:"Synthetic exception"});f.resign(row);assert.throws(()=>run(f));f.trust.get(keyId).allowExclusion=true;assert.equal(run(f).provenanceGateSatisfied,true);row.reason="Altered";assert.throws(()=>run(f));});
test("policy replay rejected",()=>{const f=fixture();f.policyId="different-policy";assert.throws(()=>run(f));});
test("missing, extra or oversized evidence rejected",()=>{for(const mutate of [f=>f.evidenceBytes.delete("AS-01"),f=>f.evidenceBytes.set("AS-99",Buffer.from("extra")),f=>f.evidenceBytes.set("AS-01",Buffer.alloc(2*1024*1024+1))]){const f=fixture();mutate(f);assert.throws(()=>run(f));}});
test("blocked evidence remains noncompliant",()=>{const f=fixture();Object.assign(f.report.rows[0],{status:"blocked",evidenceSha256:null,reason:"Pending"});f.signedReviews.delete("AS-01");f.evidenceBytes.delete("AS-01");assert.equal(run(f).provenanceGateSatisfied,false);});
test("artifact or revision mismatch rejected",()=>{const f=fixture();f.report.build.sourceSha="e".repeat(40);assert.throws(()=>run(f));});
