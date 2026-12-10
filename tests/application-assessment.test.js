import test from "node:test";
import assert from "node:assert/strict";
import {applicationCriteria,verifyApplicationAssessment as verify} from "../scripts/application-assessment.mjs";
const build={repository:"GoreeCloud/example",platform:"web",sourceSha:"a".repeat(40),externalVersion:"1.0.0",internalVersion:"rev.2",buildId:"2",artifactSha256:"b".repeat(64)};
function fixture(){
  const report={schema:"gc.application-assessment.v1",build:{...build},rows:applicationCriteria.map(x=>({id:x.id,status:"pass",evidenceSha256:"c".repeat(64),reason:null}))};
  const expectedBuild={...build},reviewedRecords=new Map(report.rows.map(r=>[r.id,{...r,build:{...build}}]));
  return {report,expectedBuild,reviewedRecords};
}
const run=f=>verify(f.report,{expectedBuild:f.expectedBuild,reviewedRecords:f.reviewedRecords});
test("15 independently reviewed criteria satisfy coverage, never release approval",()=>{const r=run(fixture());assert.equal(r.coverage,15);assert.equal(r.coverageGateSatisfied,true);assert.equal(r.releaseApproval,false);});
test("missing criterion rejected",()=>{const f=fixture();f.report.rows.pop();assert.throws(()=>run(f));});
test("duplicate criterion rejected",()=>{const f=fixture();f.report.rows[14]={...f.report.rows[0]};assert.throws(()=>run(f));});
test("stale build rejected",()=>{const f=fixture();f.report.build.buildId="3";assert.throws(()=>run(f));});
test("self-reported pass without independent review rejected",()=>{const f=fixture();f.reviewedRecords.delete("AS-01");assert.throws(()=>run(f));});
test("mismatched digest rejected",()=>{const f=fixture();f.report.rows[0].evidenceSha256="d".repeat(64);assert.throws(()=>run(f));});
test("stale independent review rejected",()=>{const f=fixture();f.reviewedRecords.get("AS-01").build.platform="desktop";assert.throws(()=>run(f));});
test("blocked or not-assessed keeps gate unsatisfied",()=>{for(const status of ["blocked","not-assessed","fail"]){const f=fixture();Object.assign(f.report.rows[0],{status,evidenceSha256:null,reason:"Pending"});f.reviewedRecords.delete("AS-01");const r=run(f);assert.equal(r.coverageGateSatisfied,false);assert.deepEqual(r.openCriteria,["AS-01"]);}});
test("not applicable needs separately reviewed matching reason",()=>{const f=fixture();const row=f.report.rows[1];Object.assign(row,{status:"not-applicable",reason:"Synthetic applicability example"});assert.throws(()=>run(f));f.reviewedRecords.set(row.id,{...row,build:{...build}});assert.equal(run(f).coverageGateSatisfied,true);row.reason="Different reason";assert.throws(()=>run(f));});
test("unrecognized status and additional fields rejected",()=>{let f=fixture();f.report.rows[0].status="waived";assert.throws(()=>run(f));f=fixture();f.report.rows[0].approval=true;assert.throws(()=>run(f));});
