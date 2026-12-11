import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validatePackedCrossEngineReceipt} from "../scripts/packed-cross-engine-receipt.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("cross-engine package qualification rejects stale, incomplete or wrong-version receipts",()=>{
 const pkg=JSON.parse(read("package.json")),sourceCommit="a".repeat(40),runtime={playwrightCore:"1.64.1",engines:{firefox:"159.0",webkit:"27.2"}};
 const record={schemaVersion:1,sourceCommit,packageName:pkg.name,packageVersion:pkg.version,archiveIntegrity:"sha512-"+Buffer.alloc(64).toString("base64"),packedFileCount:57,playwrightCoreVersion:runtime.playwrightCore,engines:Object.fromEntries(Object.entries(runtime.engines).map(([name,version])=>[name,{version,installedFixture:true,realViewportKeyboard:true}]))};
 const scope={pkg,sourceCommit,runtime};
 assert.equal(validatePackedCrossEngineReceipt(record,scope),true);
 for(const mutate of [r=>r.sourceCommit="b".repeat(40),r=>r.packageVersion="1.1.0",r=>r.archiveIntegrity="sha512-invalid",r=>r.packedFileCount=1,r=>delete r.engines.webkit,r=>r.engines.firefox.realViewportKeyboard=false,r=>r.engines.webkit.version="1",r=>r.playwrightCoreVersion="1.0.0"]){
  const invalid=structuredClone(record);mutate(invalid);assert.throws(()=>validatePackedCrossEngineReceipt(invalid,scope));
 }
});
test("protected cross-engine workflow runs offline-installed package and records both results",()=>{
 const runner=read("tests/packed-cross-engine.mjs"),ci=read(".github/workflows/ci.yml").split("  cross-engine-lab:\n")[1],recorder=read("scripts/record-cross-engine-evidence.mjs");
 for(const s of ["--offline","--ignore-scripts","assertCleanGitCheckout","digestInstalledFiles","Content-Security-Policy","blockedbyclient","setViewportSize","keyboard.press"])assert.ok(runner.includes(s),s);
 assert.match(ci,/npm run browser:packed:cross-engine/);
 assert.match(ci,/qa\/packed-cross-engine\.json/);
 assert.match(recorder,/validatePackedCrossEngineReceipt\(packedReceipt/);
 assert.match(recorder,/installedPackage:packedReceipt/);
});

test("UI Studio labels identify the actual development package, not the published baseline",()=>{
 const pkg=JSON.parse(read("package.json")),html=read("lab/index.html");
 assert.ok(html.includes(pkg.version+" · DEVELOPMENT PREVIEW"));
 assert.ok(html.includes(pkg.version+" · Local preview"));
 assert.ok(html.includes("GoreeCloud UI · "+pkg.version));
 assert.match(html,/class="gc-badge gc-badge--brand" dir="ltr"/);
 assert.doesNotMatch(html,/1\.1\.0 (?:candidate|· UNPUBLISHED CANDIDATE)/);
});
