import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {enforceReleaseIdentity} from "../scripts/release-identity.mjs";
const root=new URL("../",import.meta.url);
const plan=JSON.parse(readFileSync(new URL("registry/release-plan.v1.json",root)));
const pkg=JSON.parse(readFileSync(new URL("package.json",root)));
const decision=target=>({target,ready:true,blockers:[]});
test("historical approval cannot authorize new publication of either published identity",()=>{
 for(const version of ["1.0.0","1.1.0"]){
  for(const [target,current] of [[version,pkg.version],[pkg.version,version],[version,version]]){
   const r=enforceReleaseIdentity(decision(target),plan,{version:current});
   assert.equal(r.ready,false);assert.match(r.blockers.join(" "),/immutable/);
  }
 }
});
test("published inventory fails closed on missing, changed or duplicate baseline",()=>{
 for(const change of [p=>delete p.publishedBaselines,p=>p.publishedBaselines[0].sourceSha="0".repeat(40),p=>p.publishedBaselines.push(p.publishedBaselines[0])]){
  const p=structuredClone(plan);change(p);
  assert.match(enforceReleaseIdentity(decision(pkg.version),p,pkg).blockers.join(" "),/inventory/);
 }
});
test("maintenance planning remains non-publishable even with forged ready result",()=>{
 const r=enforceReleaseIdentity(decision("1.1.1"),plan,{version:"1.1.1"});
 assert.equal(r.ready,false);assert.match(r.blockers.join(" "),/planning-only/);
 assert.ok(!r.blockers.some(x=>x.includes("plan invalid")));
 for(const change of [p=>p.maintenanceCandidate.publicationAllowed=true,p=>p.maintenanceCandidate.gates.pop(),p=>p.maintenanceCandidate.baselineSourceSha="0".repeat(40)]){
  const p=structuredClone(plan);change(p);const r=enforceReleaseIdentity(decision("1.1.1"),p,pkg);
  assert.equal(r.ready,false);assert.match(r.blockers.join(" "),/plan invalid/);
 }
});
test("CLI supports explicit maintenance and next minor status without unlocking publish",()=>{
 const env={...process.env};delete env.GC_UI_RELEASE_EVIDENCE_FILE;delete env.GC_UI_VFS_REPORT_FILE;
 for(const target of ["1.1.0","1.1.1","1.2.0"]){
  const run=spawnSync(process.execPath,["scripts/release-readiness.mjs","--status","--target",target],{cwd:root,encoding:"utf8",env,timeout:15000});
  assert.equal(run.status,0,run.stderr);const r=JSON.parse(run.stdout);assert.equal(r.target,target);assert.equal(r.ready,false);
  if(target==="1.1.1")assert.match(r.blockers.join(" "),/planning-only/);
 }
 const strict=spawnSync(process.execPath,["scripts/release-readiness.mjs","--require-ready","--target","1.1.1"],{cwd:root,encoding:"utf8",env,timeout:15000});
 assert.equal(strict.status,2);
});
