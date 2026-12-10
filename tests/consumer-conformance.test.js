import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {gitBlobSha,verifySourceConformance} from "../scripts/consumer-conformance.mjs";
const profiles=JSON.parse(readFileSync(new URL("../registry/content-architecture-profiles.v1.json",import.meta.url),"utf8")).profiles;
function fixture(){
  const bytes=Buffer.from("const calendar = 'sample';\n"),path="src/example.js",repository="GoreeCloud/calendar",sourceSha="a".repeat(40);
  return {report:{schema:"gc.consumer-source-conformance.v1",repository,sourceSha,product:"GoreeCloud Calendar",profile:"calendar",scope:"source-only",criterion:"VQ-11",acceptance:"not-assessed",sources:[{path,blobSha:gitBlobSha(bytes),sha256:createHash("sha256").update(bytes).digest("hex")}],observations:[{id:"calendar",kind:"observed",summary:"Synthetic source observation",evidence:[{path,anchor:"const calendar"}]}]},context:{repository,sourceSha,files:new Map([[path,bytes]]),profiles}};
}
test("exact source evidence remains advisory",()=>{
 const {report,context}=fixture();const r=verifySourceConformance(report,context);
 assert.equal(r.verifiedSources,1);assert.equal(r.observations,1);assert.equal(r.acceptance,"not-assessed");assert.equal(r.visualReviewRequired,true);
 assert.equal(gitBlobSha(Buffer.from("hello\n")),"ce013625030ba8dba906f756967f9e9ca394464a");
});
test("source reports cannot claim visual approval or bypass VQ-11",()=>{
 for(const change of [r=>r.acceptance="pass",r=>r.scope="rendered",r=>r.criterion="VQ-01",r=>r.observations[0].kind="pass",r=>r.waivable=true]){
   const {report,context}=fixture();change(report);assert.throws(()=>verifySourceConformance(report,context));
 }
});
test("reject stale revisions, wrong consumer, tampered bytes and hashes",()=>{
 for(const change of [(r,c)=>c.sourceSha="b".repeat(40),(r,c)=>c.repository="GoreeCloud/database",(r,c)=>c.files.set("src/example.js",Buffer.from("tampered")),r=>r.sources[0].sha256="b".repeat(64),r=>r.sources[0].blobSha="c".repeat(40),r=>r.profile="mail"]){
   const {report,context}=fixture();change(report,context);assert.throws(()=>verifySourceConformance(report,context));
 }
});
test("reject escaping paths, duplicates, missing anchors and unexpected inputs",()=>{
 for(const change of [r=>r.sources[0].path="../secrets",r=>r.sources[0].path="/etc/passwd",r=>r.sources.push({...r.sources[0]}),r=>r.observations.push({...r.observations[0]}),r=>r.observations[0].evidence[0].anchor="missing",r=>r.observations[0].evidence[0].path="src/other.js",(r,c)=>c.files.set("extra.js",Buffer.from("extra")),r=>r.observations[0].evidence=[]]){
   const {report,context}=fixture();change(report,context);assert.throws(()=>verifySourceConformance(report,context));
 }
});
