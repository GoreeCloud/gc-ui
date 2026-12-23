#!/usr/bin/env node
/**
 * Verifies every declared public export in an exact tarball, entirely offline.
 * No registry, telemetry, installer scripts or third-party dependencies.
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditPackageExports, auditPackedBrandBoundary, auditPackedRuntimeBoundary, auditPackageInstallSafety } from "./package-audit.mjs";
import { auditTypeGraph } from "./audit-type-graph.mjs";
import { digestInstalledFiles } from "./installed-file-digests.mjs";
import { parsePackageVerificationArgs, assertIdenticalArchive } from "./package-verification-input.mjs";
import { assertCleanGitCheckout } from "./source-checkout-provenance.mjs";
import { auditPackageFootprint, packageFootprintBudget } from "./package-footprint.mjs";

const {jsonMode, archivePath, expectedVersion}=parsePackageVerificationArgs(process.argv.slice(2));
const root=fileURLToPath(new URL("../",import.meta.url));
const checkedSourceSha=assertCleanGitCheckout(root);
const pkg=JSON.parse(readFileSync(join(root,"package.json"),"utf8"));
if(expectedVersion!==null && pkg.version!==expectedVersion)
  throw new Error("Expected package version does not match the clean checkout");
auditPackageInstallSafety(pkg);
const temp=mkdtempSync(join(tmpdir(),"gc-ui-package-audit-"));
const npm=process.platform==="win32"?"npm.cmd":"npm";
const run=(cmd,args,cwd)=>execFileSync(cmd,args,{
  cwd,encoding:"utf8",timeout:90000,maxBuffer:8*1024*1024,
  env:{...process.env,npm_config_audit:"false",npm_config_fund:"false"}
});
try {
  // Check generated assets byte-for-byte; do not regenerate and silently alter
  // source material between the commit under test and npm pack.
  for(const task of ["tokens:check","icons:check","export:check"]) {
    run(npm,["run",task,"--offline"],root);
  }
  const packed=JSON.parse(run(npm,[
    "pack","--json","--ignore-scripts","--offline","--pack-destination",temp
  ],root));
  if(packed.length!==1 || packed[0].name!==pkg.name ||
    packed[0].version!==pkg.version)throw new Error("Unexpected packed artifact");
  const meta=packed[0];
  const files=new Set(meta.files.map(f=>f.path));
  const entries=auditPackageExports(pkg,files);
  auditPackedBrandBoundary(files);
  auditPackedRuntimeBoundary(files);
  for(const f of meta.files){
    if(!Number.isSafeInteger(f.size)||f.size<=0)throw new Error("Empty or invalid packed file: "+f.path);
    // Private file modes change the archive checksum and can make installed files unreadable to others.
    if((f.mode&0o644)!==0o644)throw new Error("Pack from a checkout with ordinary file permissions (umask 022): "+f.path);
    if(/(?:^|\/)(?:\.env(?:\.|$)|\.github|node_modules|tests)(?:\/|$)/.test(f.path))
      throw new Error("Non-runtime or secret material in package: "+f.path);
  }
  // Npm's integrity digest is recomputed from the actual tarball bytes, not
  // trusted solely from package metadata or the checkout.
  const archive=readFileSync(join(temp,meta.filename));
  if(archivePath!==null) assertIdenticalArchive(archivePath,archive);
  const sha512="sha512-"+createHash("sha512").update(archive).digest("base64");
  if(sha512!==meta.integrity)throw new Error("Tarball digest mismatch");
  const consumer=join(temp,"consumer");
  mkdirSync(consumer,{recursive:true});
  run(npm,["install","--offline","--ignore-scripts","--no-audit","--no-fund",
    "--package-lock=false","--prefix",consumer,join(temp,meta.filename)],consumer);
  const installRoot=join(consumer,"node_modules","@goreecloud","ui");
  const typeGraph=auditTypeGraph(pkg,files,path=>readFileSync(join(installRoot,path),"utf8"));
  const fileDigests=digestInstalledFiles(installRoot,meta.files);
  const footprint=auditPackageFootprint(fileDigests,archive.byteLength);
  // Run in the isolated installed consumer rather than against the repo tree.
  const consumerSource=`
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const entries=${JSON.stringify(entries)};
const identity=${JSON.stringify({name:pkg.name,version:pkg.version})};
const pkg=JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.resolve("@goreecloud/ui"))),"utf8"));
assert.equal(pkg.name,identity.name);
assert.equal(pkg.version,identity.version);
for(const entry of entries) {
  const name="@goreecloud/ui"+(entry.specifier==="."?"":entry.specifier.slice(1));
  const path=fileURLToPath(import.meta.resolve(name));
  const asset=readFileSync(path);
  assert.ok(asset.length>0,name+" empty");
  if(entry.kind==="js") {
    const exports=await import(name);
    assert.ok(Object.keys(exports).length>0,name+" has no exports");
  }else if(entry.target.endsWith(".json")){
    JSON.parse(asset.toString("utf8"));
  }else if(entry.target.endsWith(".css")){
    assert.match(asset.toString("utf8"),/gc[-_]/);
  }else if(entry.target.endsWith(".svg")){
    assert.match(asset.toString("utf8"),/<svg/);
  }
}
const root=await import("@goreecloud/ui");
assert.equal(typeof root.applyTheme,"function");
assert.equal(typeof root.initSignalBoard,"function");
console.log("Verified "+entries.length+" public specifiers from installed offline tarball");
`;
  writeFileSync(join(consumer,"verify.mjs"),consumerSource,"utf8");
  const consumerResult=run(process.execPath,["verify.mjs"],consumer).trim();
  if(assertCleanGitCheckout(root)!==checkedSourceSha)
    throw new Error("Git HEAD changed during offline installed-package checks");
  if(jsonMode){
    // Checked-out Git SHA identifies tested source; this is NOT a signed release.
    const sourceSha=assertCleanGitCheckout(root);
    if(sourceSha!==checkedSourceSha)throw new Error("Git HEAD changed during package verification");
    if(!/^[a-f0-9]{40}$/.test(sourceSha))throw new Error("Missing checked-out Git SHA");
    const evidence={
      schemaVersion:1,
      kind:"offline-verified-package-candidate",
      status:"development-evidence-not-stable",
      published:false,
      signed:false,
      sourceSha,
      checkedAt:new Date().toISOString(),
      package:{
        name:meta.name,version:meta.version,tarball:meta.filename,
        bytes:archive.byteLength,
        sha256:createHash("sha256").update(archive).digest("hex"),
        sha512Integrity:sha512
      },
      runtime:{node:process.versions.node,npm:run(npm,["--version"],root).trim()},
      checks:{
        ...(archivePath===null?{}:{suppliedArchiveMatchesSourcePack:true}),
        generatorOutputsChecked:true,everyPublicExportResolved:true,
        installedOffline:true,installScriptsDisabled:true,
        publicTypeGraphChecked:true,typeEntryCount:typeGraph.entryCount,
        installedFileDigestsChecked:true,
        publicExportCount:entries.length,packedFileCount:files.size,
        isolatedConsumerResult:consumerResult
      },
      footprint:{...footprint,budget:packageFootprintBudget},
      packedFiles:fileDigests
    };
    console.log(JSON.stringify(evidence,null,2));
  }else{
    console.log(consumerResult);
    console.log("Packaged "+files.size+" files; SHA512 digest rechecked locally; no script execution");
    console.log("Footprint: "+JSON.stringify(footprint));
  }
}finally {
  rmSync(temp,{recursive:true,force:true});
}
