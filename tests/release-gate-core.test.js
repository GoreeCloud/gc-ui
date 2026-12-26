import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateReleaseReadiness,REQUIRED_RELEASE_GATES,validateExternalReleaseEvidence,parseReleaseEvidenceTimestamp, PUBLISHED_RELEASES, blockRepublication, releaseGatesFor, DEVELOPMENT_GATES } from "../scripts/release-gate-core.mjs";

const load=path=>JSON.parse(readFileSync(new URL("../"+path,import.meta.url),"utf8"));
const currentPlan=load("registry/release-plan.v1.json");
const pkg=load("package.json");
const sha="0123456789abcdef0123456789abcdef01234567";
const goodEvidence={
  url:"https://github.com/GoreeCloud/gc-ui/actions/runs/43440375003",
  sourceSha:sha,testedAt:"2026-11-13T14:00:00Z",
  summary:"Source verified on a particular tested release candidate."
};
const clone=v=>JSON.parse(JSON.stringify(v));
const setup=()=>{
  const plan=clone(currentPlan);
  const fakePkg={...clone(pkg),version:"1.0.0"};
  plan.currentPackageVersion="1.0.0";
  plan.status="candidate-verified";
  plan.webFoundations.status="verified";
  for(const gate of plan.gates){
    gate.status="verified";
    gate.evidence=[clone(goodEvidence)];
  }
  return {plan,pkg:fakePkg};
};
const check=(a,options={})=>evaluateReleaseReadiness(a.plan,a.pkg,{
  sourceSha:sha,cleanTree:true,...options
});
test("stable release requires all eight immutable blocking gates",()=>{
  assert.deepEqual(REQUIRED_RELEASE_GATES,currentPlan.gates.map(g=>g.id));
  const candidate=setup();
  assert.equal(check(candidate).ready,true,
    "A formally complete synthetic record must validate before negative tests");
  for(const id of REQUIRED_RELEASE_GATES){
    const missing=setup();missing.plan.gates=missing.plan.gates.filter(g=>g.id!==id);
    assert.equal(check(missing).ready,false,id+" missing");
    const disabled=setup();disabled.plan.gates.find(g=>g.id===id).blocking=false;
    assert.ok(check(disabled).blockers.includes("Mandatory gate disabled: "+id));
    const pending=setup();pending.plan.gates.find(g=>g.id===id).status="open";
    assert.ok(check(pending).blockers.includes("Open gate: "+id));
  }
  const duplicated=setup();duplicated.plan.gates.push(clone(duplicated.plan.gates[0]));
  assert.equal(check(duplicated).ready,false);
});
test("release gate rejects stale, malformed and unverifiable evidence metadata",()=>{
  const changes=[
    {sourceSha:"ffffffffffffffffffffffffffffffffffffffff"},
    {sourceSha:"short"},
    {url:"http://github.com/GoreeCloud/gc-ui/issues/85"},
    {url:"https://example.com/review"},
    {url:"https://name:password@github.com/GoreeCloud/gc-ui/issues/85"},
    {url:"not a URL"},
    {testedAt:"not-a-date"},
    {summary:"short"}
  ];
  for(const edit of changes){
    const candidate=setup();
    Object.assign(candidate.plan.gates[0].evidence[0],edit);
    assert.equal(check(candidate).ready,false,JSON.stringify(edit));
  }
});
test("evidence timestamp parser rejects impossible dates, ambiguous zones and future claims",()=>{
 const now=Date.parse("2026-11-15T22:00:00Z");
 for(const text of [
  "2026-02-31T14:00:00Z", "2026-13-10T14:00:00Z",
  "2026-11-15T25:00:00Z", "2026-11-15T18:60:00Z",
  "2026-11-15T18:00:60Z", "2026-11-15T18:00:00",
  "2026-11-15T18:00:00+14:30", "2026-11-15T18:00:00+15:00",
  "2099-01-01T00:00:00Z", "not-a-date"
 ])assert.equal(parseReleaseEvidenceTimestamp(text,now),null,text);
 assert.equal(parseReleaseEvidenceTimestamp("2026-11-15T16:00:00-06:00",now),now);
 assert.equal(parseReleaseEvidenceTimestamp("2026-11-15T22:04:59Z",now),now+299000,
  "Up to five minutes of review clock skew is permitted");
 assert.equal(parseReleaseEvidenceTimestamp("2026-11-15T22:05:01Z",now),null);
});
test("a post-commit approval cannot predate its cited gate evidence",()=>{
 const candidate=setup();
 const external={
  schemaVersion:1,packageName:"@goreecloud/ui",targetVersion:"1.0.0",
  sourceSha:sha,decision:"verified",maintainerApproval:true,
  reviewer:"GoreeCloud founder",reviewedAt:"2026-11-13T17:00:00Z",
  reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/85#issuecomment-999",
  gates:REQUIRED_RELEASE_GATES.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))
 };
 assert.equal(validateExternalReleaseEvidence(external,candidate.pkg,sha),true);
 external.reviewedAt="2026-11-13T13:59:59Z";
 assert.equal(validateExternalReleaseEvidence(external,candidate.pkg,sha),false);
 external.reviewedAt="2026-11-13T17:00:00Z";
 external.gates[0].evidence[0].testedAt="2099-01-01T00:00:00Z";
 assert.equal(validateExternalReleaseEvidence(external,candidate.pkg,sha),false);
 external.gates[0].evidence[0].testedAt="2026-02-31T14:00:00Z";
 assert.equal(validateExternalReleaseEvidence(external,candidate.pkg,sha),false);
});

test("source SHA and clean checkout required even if all metadata says verified",()=>{
  const candidate=setup();
  assert.equal(check(candidate,{sourceSha:null}).ready,false);
  assert.equal(check(candidate,{cleanTree:false}).ready,false);
  candidate.plan.webFoundations.status="planned";
  assert.equal(check(candidate).ready,false);
  candidate.plan.webFoundations.status="verified";
  candidate.plan.webFoundations.rootEntryStatus="stable";
  assert.equal(check(candidate).ready,false);
});
test("cannot silently promote preview exports or omit root API classification",()=>{
  const candidate=setup();
  candidate.plan.webFoundations.deferredPreviewExports=
    candidate.plan.webFoundations.deferredPreviewExports.filter(x=>x!==".");
  assert.equal(check(candidate).ready,false);
  const mixed=setup();
  mixed.plan.webFoundations.candidateStableExports.push("./commands");
  mixed.plan.webFoundations.deferredPreviewExports=
    mixed.plan.webFoundations.deferredPreviewExports.filter(x=>x!=="./commands");
  assert.equal(check(mixed).ready,false,
    "Silently promoting preview routes must not pass the frozen 1.0 contract");
  const missing=setup();
  missing.plan.webFoundations.rootSymbolClassification.candidateStable=[];
  assert.equal(check(missing).ready,false);
});
test("current exact-version draft remains blocked without fabricated acceptance",()=>{
  const result=evaluateReleaseReadiness(currentPlan,pkg,{sourceSha:sha,cleanTree:true});
  assert.equal(result.target,pkg.version);
  assert.equal(result.ready,false);
  assert.ok(result.blockers.includes("Open gate: public-api-contract"));
  assert.ok(result.blockers.includes("Open gate: release-record"));
});

test("post-commit external decision can qualify unchanged open gate records after true acceptance",()=>{
  const candidate=setup();
  // Source gate statuses stay OPEN; post-commit decisions are outside Git.
  for(const gate of candidate.plan.gates){gate.status="open";gate.evidence=[];}
  const external={
    schemaVersion:1,packageName:"@goreecloud/ui",targetVersion:"1.0.0",
    sourceSha:sha,decision:"verified",maintainerApproval:true,
    reviewer:"GoreeCloud founder",reviewedAt:"2026-11-13T17:00:00Z",
    reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/85#issuecomment-999",
    gates:REQUIRED_RELEASE_GATES.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))
  };
  assert.equal(check(candidate).ready,false,"Open source gates cannot pass by default");
  assert.equal(validateExternalReleaseEvidence(external,candidate.pkg,sha),true);
  assert.equal(check(candidate,{externalEvidence:external}).ready,true,
    "Complete same-SHA post-commit metadata qualifies only with affirmative review");
  const disabled=clone(candidate);
  disabled.plan.gates[0].blocking=false;
  assert.equal(check(disabled,{externalEvidence:external}).ready,false,
    "Post-commit record may not override disabled mandatory source policy");
  for(const mutate of [
    x=>x.gates.pop(),
    x=>x.gates.push(clone(x.gates[0])),
    x=>x.sourceSha="0000000000000000000000000000000000000000",
    x=>x.reviewUrl="https://example.com/approval",
    x=>x.maintainerApproval=false,
    x=>x.gates[0].status="open",
    x=>x.gates[0].evidence[0].sourceSha="0000000000000000000000000000000000000000",
    x=>x.gates[0].evidence[0].url="http://github.com/GoreeCloud/gc-ui/issues/85"
  ]){
    const record=clone(external);mutate(record);
    assert.equal(check(candidate,{externalEvidence:record}).ready,false,JSON.stringify(record).slice(0,140));
  }
  candidate.plan.status="candidate-unverified";
  assert.equal(check(candidate,{externalEvidence:external}).ready,false,
    "External review cannot override unqualified source status");
});


test("1.1 stabilization has independent exact-version, source and evidence gates",()=>{
  const draft=check({plan:{...currentPlan,currentPackageVersion:"1.0.0"},pkg:{...pkg,version:"1.0.0"}},{targetVersion:"1.1.0"});
  assert.equal(draft.ready,false);
  assert.equal(draft.target,"1.1.0");
  assert.ok(draft.blockers.includes("Package is not version 1.1.0"));
  assert.ok(draft.blockers.includes("Evidence collected after the commit is required for 1.1.0"));
  const candidate=setup();
  candidate.pkg.version="1.1.0";
  candidate.plan.currentPackageVersion="1.1.0";
  const track=candidate.plan.followOnReleases.find(x=>x.version==="1.1.0");
  track.status="candidate-verified";
  const external={schemaVersion:1,packageName:"@goreecloud/ui",targetVersion:"1.1.0",sourceSha:sha,
    decision:"verified",maintainerApproval:true,reviewer:"Synthetic test reviewer",
    reviewedAt:"2026-11-13T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/85",
    gates:REQUIRED_RELEASE_GATES.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))};
  assert.equal(check(candidate).ready,false,"1.0 evidence cannot satisfy the independent 1.1 gates");
  assert.equal(check(candidate,{externalEvidence:external}).ready,true,"Complete synthetic 1.1 metadata may validate; not actual approval");
  for(const edit of [
    x=>x.plan.followOnReleases.push(clone(track)),
    x=>x.plan.followOnReleases[0].baselineSourceSha="0".repeat(40),
    x=>x.plan.followOnReleases[0].scopeId="unreviewed",
    x=>x.plan.followOnReleases[0].status="stabilizing",
    x=>x.plan.followOnReleases[0].gates.pop(),
    x=>x.plan.followOnReleases[0].gates[0].blocking=false,
    x=>x.plan.followOnReleases[0].gates[0].status="verified",
    x=>x.plan.webFoundations.candidateStableExports.pop(),
    x=>x.plan.webFoundations.rootSymbolClassification.candidateStable.pop()
  ]){const changed=clone(candidate);edit(changed);assert.equal(check(changed,{externalEvidence:external}).ready,false);}
  for(const edit of [
    x=>x.targetVersion="1.0.0",x=>x.sourceSha="0".repeat(40),
    x=>x.maintainerApproval=false,x=>x.gates=x.gates.filter(g=>g.id!=="real-web-acceptance"),
    x=>x.gates[0].evidence[0].testedAt="2099-01-01T00:00:00Z"
  ]){const changed=clone(external);edit(changed);assert.equal(check(candidate,{externalEvidence:changed}).ready,false);}
  assert.equal(check(candidate,{externalEvidence:external,cleanTree:false}).ready,false);
  assert.equal(check(candidate,{externalEvidence:external,targetVersion:"1.2.0"}).ready,false);
});

test("a development version can never be released, even with complete evidence",()=>{
 const candidate={plan:clone(currentPlan),pkg:{...clone(pkg),version:"1.4.0-dev.1"}};
 candidate.plan.currentPackageVersion="1.4.0-dev.1";
 candidate.plan.developmentCandidate={version:"1.4.0-dev.1",targetVersion:"1.4.0",status:"development",baselineTag:"v1.3.0",baselineSourceSha:PUBLISHED_RELEASES["1.3.0"],published:false,publicationAllowed:false,
  gates:DEVELOPMENT_GATES.map(id=>({id,blocking:true,status:"open",evidence:[]}))};
 const complete=v=>({schemaVersion:1,packageName:pkg.name,targetVersion:v,sourceSha:sha,decision:"verified",maintainerApproval:true,reviewer:"Synthetic reviewer",
  reviewedAt:"2026-11-13T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/85",gates:DEVELOPMENT_GATES.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))});
 for(const targetVersion of ["1.4.0-dev.1","1.0.0","1.1.0","1.2.0","1.3.0","1.4.0"]){
  const result=check(candidate,{targetVersion,externalEvidence:complete(targetVersion)});
  assert.equal(result.ready,false);assert.ok(result.blockers.includes("Development version is not eligible for Stable publication"));
 }
 assert.equal(validateExternalReleaseEvidence(complete("1.4.0-dev.1"),candidate.pkg,sha),false);
 for(const [edit,expected] of [
  [t=>t.gates.pop(),"Mandatory release gate inventory changed"],[t=>t.publicationAllowed=true,"Development publication lock is missing"],
  [t=>t.baselineSourceSha="0".repeat(40),"Published rollback baseline is missing or changed"],[t=>t.version="1.4.0","Package/development plan version mismatch"]
 ]){const changed=clone(candidate);edit(changed.plan.developmentCandidate);assert.ok(check(changed).blockers.includes(expected),expected);}
});
test("a published version cannot be published again",()=>{
 const ready=()=>({ready:true,blockers:[]});
 for(const version of Object.keys(PUBLISHED_RELEASES)){
  const result=blockRepublication(ready(),currentPlan,{version});assert.equal(result.ready,false);assert.match(result.blockers[0],/already published/);
 }
 assert.equal(blockRepublication(ready(),currentPlan,{version:"1.4.0"}).ready,true);
 const changed=clone(currentPlan);changed.publishedBaselines[1].sourceSha="0".repeat(40);
 assert.deepEqual(blockRepublication(ready(),changed,{version:"1.4.0"}).blockers,["Published release inventory missing or changed"]);
});

test("1.2.0 needs its own evidence, scope and 1.1.0 rollback",()=>{
 const candidate=()=>({plan:{...clone(currentPlan),currentPackageVersion:"1.2.0"},pkg:{...clone(pkg),version:"1.2.0"}});
 const evidence=v=>({schemaVersion:1,packageName:pkg.name,targetVersion:v,sourceSha:sha,decision:"verified",maintainerApproval:true,reviewer:"Synthetic founder",
  reviewedAt:"2026-11-13T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/202",gates:REQUIRED_RELEASE_GATES.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))});
 assert.equal(check(candidate()).ready,false);
 assert.equal(check(candidate(),{externalEvidence:evidence("1.2.0")}).ready,true,"a complete synthetic record validates; it is not an approval");
 assert.equal(check(candidate(),{externalEvidence:evidence("1.1.0")}).ready,false,"1.1.0 evidence cannot be reused");
 const done=blockRepublication(check(candidate(),{externalEvidence:evidence("1.2.0")}),currentPlan,{version:"1.2.0"});
 assert.equal(done.ready,false,"1.2.0 is published, so complete evidence no longer opens the gate");
 for(const edit of [t=>t.scopeId="content-first-web-foundation",t=>t.baselineTag="v1.0.0",t=>t.baselineSourceSha=PUBLISHED_RELEASES["1.0.0"],t=>t.status="candidate-scope",t=>t.gates.pop(),t=>t.gates[0].status="verified"]){
  const c=candidate();edit(c.plan.followOnReleases.find(r=>r.version==="1.2.0"));assert.equal(check(c,{externalEvidence:evidence("1.2.0")}).ready,false,String(edit));
 }
});

test("1.3.0 also needs proof for the Android library",()=>{
 const candidate=()=>({plan:{...clone(currentPlan),currentPackageVersion:"1.3.0"},pkg:{...clone(pkg),version:"1.3.0"}});
 const evidence=(ids=releaseGatesFor("1.3.0"),v="1.3.0")=>({schemaVersion:1,packageName:pkg.name,targetVersion:v,sourceSha:sha,decision:"verified",maintainerApproval:true,reviewer:"Synthetic founder",
  reviewedAt:"2026-11-13T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/202",gates:ids.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))});
 assert.deepEqual(releaseGatesFor("1.2.0"),[...REQUIRED_RELEASE_GATES]);
 assert.deepEqual(releaseGatesFor("1.3.0"),[...REQUIRED_RELEASE_GATES,"android-library"]);
 assert.equal(check(candidate()).ready,false);
 assert.equal(check(candidate(),{externalEvidence:evidence()}).ready,true,"a complete synthetic record validates; it is not an approval");
 assert.equal(blockRepublication(check(candidate(),{externalEvidence:evidence()}),currentPlan,{version:"1.3.0"}).ready,false,"1.3.0 is published, so complete evidence no longer opens the gate");
 assert.equal(check(candidate(),{externalEvidence:evidence(REQUIRED_RELEASE_GATES)}).ready,false,"web evidence alone is not enough");
 assert.equal(check(candidate(),{externalEvidence:evidence(undefined,"1.2.0")}).ready,false,"1.2.0 evidence cannot be reused");
 for(const edit of [t=>t.scopeId="compatible-web-corrections",t=>t.baselineTag="v1.1.0",t=>t.baselineSourceSha=PUBLISHED_RELEASES["1.1.0"],t=>t.status="candidate-scope",t=>t.gates.pop(),t=>t.gates.at(-1).blocking=false,t=>t.gates.at(-1).status="verified"]){
  const c=candidate();edit(c.plan.followOnReleases.find(r=>r.version==="1.3.0"));assert.equal(check(c,{externalEvidence:evidence()}).ready,false,String(edit));
 }
});

test("1.4.0 needs its own evidence, scope and 1.3.0 rollback",()=>{
 const candidate=()=>({plan:clone(currentPlan),pkg:clone(pkg)});
 const evidence=(ids=releaseGatesFor("1.4.0"),v="1.4.0")=>({schemaVersion:1,packageName:pkg.name,targetVersion:v,sourceSha:sha,decision:"verified",maintainerApproval:true,reviewer:"Synthetic founder",
  reviewedAt:"2026-11-13T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/202",gates:ids.map(id=>({id,status:"verified",evidence:[clone(goodEvidence)]}))});
 assert.deepEqual(releaseGatesFor("1.4.0"),[...REQUIRED_RELEASE_GATES,"android-library"]);
 assert.equal(pkg.version,"1.4.0");assert.equal(check(candidate()).ready,false);
 assert.equal(check(candidate(),{externalEvidence:evidence()}).ready,true,"a complete synthetic record validates; it is not an approval");
 assert.equal(check(candidate(),{externalEvidence:evidence(REQUIRED_RELEASE_GATES)}).ready,false,"web evidence alone is not enough");
 assert.equal(check(candidate(),{externalEvidence:evidence(undefined,"1.3.0")}).ready,false,"1.3.0 evidence cannot be reused");
 for(const edit of [t=>t.scopeId="first-android-library",t=>t.baselineTag="v1.2.0",t=>t.baselineSourceSha=PUBLISHED_RELEASES["1.2.0"],t=>t.status="candidate-scope",t=>t.gates.pop(),t=>t.gates.at(-1).blocking=false,t=>t.gates.at(-1).status="verified"]){
  const c=candidate();edit(c.plan.followOnReleases.find(r=>r.version==="1.4.0"));assert.equal(check(c,{externalEvidence:evidence()}).ready,false,String(edit));
 }
});
