#!/usr/bin/env node
/** Packs, installs and checks the optional Keyline package offline. Publishes nothing. */
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {digestInstalledFiles} from "./installed-file-digests.mjs";
import {auditPackageFootprint,keylineFootprintBudget} from "./package-footprint.mjs";
import {assertIdenticalArchive,parsePackageVerificationArgs} from "./package-verification-input.mjs";

const source=fileURLToPath(new URL("../packages/keyline/",import.meta.url));
const sha=data=>createHash("sha256").update(data).digest("hex");
const npm=process.platform==="win32"?"npm.cmd":"npm";
export function verifyKeylinePackage({archivePath=null,expectedVersion=null}={}){
  const pkg=JSON.parse(readFileSync(join(source,"package.json"),"utf8"));
  const main=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
  assert.equal(pkg.name,"@goreecloud/ui-keyline");
  assert.equal(pkg.version,main.version,"Both packages carry the same version");
  if(expectedVersion!==null)assert.equal(pkg.version,expectedVersion,"Expected package version does not match the checkout");
  assert.equal(pkg.private,true,"Publication stays blocked until this package has its own release gate");
  for(const key of ["scripts","bin","dependencies","devDependencies","peerDependencies","optionalDependencies"])assert.equal(pkg[key],undefined,"Icon files only: "+key);
  const temp=mkdtempSync(join(tmpdir(),"gc-ui-keyline-package-"));
  const run=(args,cwd)=>execFileSync(npm,args,{cwd,encoding:"utf8",timeout:120000,maxBuffer:1<<24,env:{...process.env,npm_config_cache:join(temp,"cache"),npm_config_update_notifier:"false"}});
  try{
    const [meta]=JSON.parse(run(["pack","--json","--offline","--ignore-scripts","--pack-destination",temp],source));
    const tarball=join(temp,meta.filename),archive=readFileSync(tarball);
    if(archivePath!==null)assertIdenticalArchive(archivePath,archive);
    const consumer=join(temp,"consumer");mkdirSync(consumer);
    writeFileSync(join(consumer,"package.json"),'{"name":"fixture","private":true}');
    run(["install","--offline","--ignore-scripts","--no-audit","--no-fund",tarball],consumer);
    const installed=join(consumer,"node_modules/@goreecloud/ui-keyline"),require=createRequire(join(consumer,"x.js"));
    const read=name=>readFileSync(require.resolve(pkg.name+name.slice(1)));
    const registry=JSON.parse(read("./registry"));
    assert.deepEqual(Object.keys(pkg.exports).sort(),[...Object.keys(registry.assets).map(v=>"./"+v),"./license","./registry"].sort());
    for(const [variant,asset] of Object.entries(registry.assets))assert.equal(sha(read("./"+variant)),asset.sha256,variant);
    assert.equal(sha(read("./license")),registry.licenseSha256);
    assert.equal(sha(readFileSync(join(installed,"LICENSE"))),registry.licenseSha256,"Package license is the upstream notice");
    const expected=["LICENSE","README.md","package.json",...Object.values(pkg.exports).map(p=>p.slice(2))].sort();
    assert.deepEqual(meta.files.map(f=>f.path).sort(),expected);
    const files=digestInstalledFiles(installed,meta.files);
    return {name:pkg.name,version:pkg.version,tarball:meta.filename,sha256:sha(archive),published:false,
      footprint:auditPackageFootprint(files,archive.byteLength,keylineFootprintBudget),files};
  }finally{rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {jsonMode,archivePath,expectedVersion}=parsePackageVerificationArgs(process.argv.slice(2));
  const result=verifyKeylinePackage({archivePath,expectedVersion});
  console.log(jsonMode?JSON.stringify(result,null,2):"Verified "+result.name+" "+result.version+" offline: "+result.files.length+" files, "+result.footprint.archiveBytes+" bytes, SHA-256 "+result.sha256+". Not published.");
}
