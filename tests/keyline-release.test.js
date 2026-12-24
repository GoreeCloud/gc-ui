import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {KEYLINE_GATES,evaluateKeylineRelease,matchesUpstream} from "../scripts/keyline-release.mjs";
const sha="0123456789abcdef0123456789abcdef01234567",name="@goreecloud/ui-keyline";
const record=(version="1.4.0")=>({schemaVersion:1,packageName:name,targetVersion:version,sourceSha:sha,decision:"verified",maintainerApproval:true,reviewer:"Synthetic founder",
 reviewedAt:"2026-12-23T17:00:00Z",reviewUrl:"https://github.com/GoreeCloud/gc-ui/issues/202",
 gates:KEYLINE_GATES.map(id=>({id,status:"verified",evidence:[{url:"https://github.com/GoreeCloud/gc-ui/actions/runs/1",sourceSha:sha,testedAt:"2026-12-23T16:00:00Z",summary:"Synthetic evidence for the gate test."}]}))});
const good=()=>({pkg:{name,version:"1.4.0",private:true},main:{version:"1.4.0"},sha,clean:true,live:{package:true,upstream:true},evidence:record()});
test("the Keyline gate opens only with every live check and complete evidence",()=>{
 assert.deepEqual(evaluateKeylineRelease(good()).blockers,[],"a complete synthetic record validates; it is not an approval");
 for(const edit of [
  c=>c.evidence=null,c=>c.clean=false,c=>c.sha=null,c=>c.live.package=false,c=>c.live.upstream=undefined,c=>c.pkg.private=false,c=>c.pkg.name="other",
  c=>c.main.version="1.4.1",c=>{c.pkg.version=c.main.version="1.4.0-dev.1";c.evidence=record("1.4.0-dev.1");},c=>{c.pkg.version=c.main.version="1.2.0";c.evidence=record("1.2.0");},
  c=>c.evidence.packageName="@goreecloud/ui",c=>c.evidence.sourceSha="0".repeat(40),c=>c.evidence.maintainerApproval=false,c=>c.evidence.gates.pop(),
  c=>c.evidence.gates[0].status="open",c=>c.evidence.gates[0].evidence=[],c=>c.evidence.reviewedAt="2026-12-23T15:00:00Z"
 ]){const c=good();edit(c);assert.equal(evaluateKeylineRelease(c).ready,false,String(edit));}
 assert.deepEqual(evaluateKeylineRelease({...good(),evidence:null}).blockers,KEYLINE_GATES.map(id=>"Open gate: "+id));
});
test("the current source is blocked, and another archive is not accepted as the original",()=>{
 const script=fileURLToPath(new URL("../scripts/keyline-release.mjs",import.meta.url));
 const run=spawnSync(process.execPath,[script,"--require-ready"],{encoding:"utf8",env:{...process.env,GC_UI_KEYLINE_EVIDENCE_FILE:""}});
 assert.equal(run.status,1);assert.match(run.stderr,/development version cannot be released/);assert.match(run.stderr,/icons were not compared with the original package/);assert.match(run.stderr,/Open gate: icon-acceptance/);
 assert.equal(spawnSync(process.execPath,[script,"--publish"]).status,2);
 assert.throws(()=>matchesUpstream(script,{integrity:"sha512-x",assets:{},names:[]}),/not the recorded original/);
});
