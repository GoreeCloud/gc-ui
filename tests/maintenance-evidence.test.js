import {test} from "node:test";
import assert from "node:assert/strict";
import {inspectMaintenanceEvidence,MAINTENANCE_BASELINE} from "../scripts/maintenance-evidence-core.mjs";
import {REQUIRED_RELEASE_GATES} from "../scripts/release-gate-core.mjs";
const now=Date.parse("2026-12-12T10:00:00Z");
function fixture(version="1.1.1-dev.1"){
 const context={packageName:"@goreecloud/ui",packageVersion:version,sourceSha:"a".repeat(40),archiveSha256:"b".repeat(64),cleanTree:true};
 const record={schemaVersion:1,targetVersion:"1.1.1",...context,baselineTag:MAINTENANCE_BASELINE.tag,
  baselineSourceSha:MAINTENANCE_BASELINE.sourceSha,baselineArchiveSha256:MAINTENANCE_BASELINE.archiveSha256,
  gates:REQUIRED_RELEASE_GATES.map(id=>({id,status:"evidence-collected",evidence:[{
   sourceSha:context.sourceSha,archiveSha256:context.archiveSha256,testedAt:"2026-12-12T09:00:00Z",
   url:"https://github.com/GoreeCloud/gc-ui/issues/202",summary:"Synthetic regression fixture only"}]}))};
 return {record,context};
}
const inspect=f=>inspectMaintenanceEvidence(f.record,f.context,now);
test("complete inventory remains explicitly non-authorizing for development and exact target",()=>{
 for(const version of ["1.1.1-dev.1","1.1.1"]){
  const r=inspect(fixture(version));assert.equal(r.valid,true);assert.equal(r.inventoryComplete,true);
  assert.equal(r.ready,false);assert.equal(r.publicationAllowed,false);
 }
});
test("open gates are visible and never complete",()=>{
 const f=fixture();f.record.gates[0].status="open";f.record.gates[0].evidence=[];
 const r=inspect(f);assert.equal(r.valid,true);assert.equal(r.inventoryComplete,false);assert.deepEqual(r.missing,[REQUIRED_RELEASE_GATES[0]]);
});
test("rejects stale source, archive, baseline, version and dirty checkout",()=>{
 for(const mutate of [
  f=>f.record.sourceSha="c".repeat(40),f=>f.record.archiveSha256="d".repeat(64),
  f=>f.record.baselineArchiveSha256="e".repeat(64),f=>f.record.packageVersion="1.1.1",
  f=>f.context.cleanTree=false,f=>f.context.packageVersion="1.1.0",
  f=>f.record.gates[0].evidence[0].sourceSha="c".repeat(40),
  f=>f.record.gates[0].evidence[0].archiveSha256="d".repeat(64)
 ]){const f=fixture();mutate(f);const r=inspect(f);assert.equal(r.valid,false);assert.equal(r.ready,false);}
});
test("rejects missing or duplicate gates, approval state and hidden evidence",()=>{
 for(const mutate of [
  f=>f.record.gates.pop(),f=>f.record.gates[1]=f.record.gates[0],
  f=>f.record.gates[0].status="verified",f=>f.record.gates[0].status="open",
  f=>f.record.gates[0].evidence=[]
 ]){const f=fixture();mutate(f);assert.equal(inspect(f).valid,false);}
});
test("rejects impossible or future dates, credentialed URLs and malformed input",()=>{
 for(const mutate of [
  f=>f.record.gates[0].evidence[0].testedAt="2026-02-31T09:00:00Z",
  f=>f.record.gates[0].evidence[0].testedAt="2026-12-13T09:00:00Z",
  f=>f.record.gates[0].evidence[0].url="https://user:pass@github.com/",
  f=>f.record.gates[0].evidence[0].url="http://github.com/",
  f=>f.record=null
 ]){const f=fixture();mutate(f);assert.equal(inspect(f).valid,false);}
});
