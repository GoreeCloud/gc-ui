import {test} from "node:test";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {gzipSync} from "node:zlib";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {buildKeylinePack,validatePacks,writeKeylinePack,parseArguments,planKeylinePacks} from "../scripts/export-keyline-pack.mjs";
test("semantic packs use admitted glyphs and retain distinct critical actions",()=>{
 validatePacks();
 const {manifest}=buildKeylinePack({packNames:["finance","photos","video","ai","settings-security","workspace"]});
 const r=manifest.roles;
 assert.notEqual(r["finance.transfer-between-accounts"],r["workspace.refresh"]);
 assert.notEqual(r["photos.album-gallery"],r["workspace.document"]);
 assert.notEqual(r["video.play"],r["video.record"]);
 assert.notEqual(r["ai.generate-content"],r["workspace.search"]);
 assert.ok(manifest.count>=50);
});
test("subsets are deterministic, deduplicated, attributed and materially smaller",()=>{
 const a=buildKeylinePack({packNames:["finance"],names:["credit-card","search"]});
 const b=buildKeylinePack({names:["search","credit-card"],packNames:["finance","finance"]});
 assert.deepEqual(a,b);assert.equal(a.manifest.count,9);
 assert.ok(a.manifest.spriteBytes<a.manifest.sourceBytes/20);
 assert.match(a.license,/MIT License/);
 assert.match(a.sprite,/id="keyline-credit-card"/);
 assert.doesNotMatch(a.sprite,/id="keyline-search-2"/);
 for(const variant of ["rounded-stroke","rounded-two-tone","rounded-duotone","rounded-fill","sharp-stroke","sharp-two-tone","sharp-duotone","sharp-fill"]){
   const p=buildKeylinePack({names:["search"],variant});assert.equal(p.manifest.variant,variant);assert.equal(p.manifest.count,1);
 }
});
test("invalid input fails closed before filesystem writes; existing directories cannot be overwritten",()=>{
 const root=mkdtempSync(join(tmpdir(),"gc-keyline-pack-"));
 try{
   const target=join(root,"new");
   for(const options of [{},{names:["../secret"]},{packNames:["constructor"]},{names:["search"],variant:"../x"}])assert.throws(()=>writeKeylinePack(target,options));
   assert.equal(existsSync(target),false);
   const m=writeKeylinePack(target,{names:["search"]});
   assert.equal(JSON.parse(readFileSync(join(target,"keyline-pack.json"),"utf8")).spriteSha256,m.spriteSha256);
   assert.throws(()=>writeKeylinePack(target,{names:["bell"]}),/EEXIST/);
   assert.match(readFileSync(join(target,"keyline.svg"),"utf8"),/keyline-search/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test("CLI arguments reject unknown flags, missing values, duplicates and absent output",()=>{
 for(const args of [[],["--out"],["--out","x","--out","y"],["--bad","x"],["--names","search"]])assert.throws(()=>parseArguments(args));
 assert.deepEqual(parseArguments(["--pack","finance,ai","--names","search","--out","new"]),{packNames:["finance","ai"],names:["search"],variant:"rounded-stroke",out:"new"});
});

test("read-only planning reports exact deterministic size and digest for all variants",()=>{
 const a=planKeylinePacks({packNames:["finance"],names:["search"]});
 const b=planKeylinePacks({names:["search"],packNames:["finance","finance"]});
 assert.deepEqual(a,b);
 assert.equal(a.variants.length,8);
 for(const row of a.variants){
  const {sprite,license,manifest}=buildKeylinePack({packNames:["finance"],names:["search"],variant:row.variant});
  assert.equal(row.count,manifest.count);
  assert.equal(row.spriteSha256,manifest.spriteSha256);
  assert.equal(row.spriteBytes,Buffer.byteLength(sprite));
  assert.equal(row.spriteGzipBytes,gzipSync(sprite,{level:9}).byteLength);
  assert.equal(row.licenseBytes,Buffer.byteLength(license));
  assert.equal(row.manifestBytes,Buffer.byteLength(JSON.stringify(manifest,null,2)+"\n"));
  assert.ok(row.spriteGzipBytes<row.sourceGzipBytes);
 }
 assert.throws(()=>planKeylinePacks({names:["not-a-real-glyph-999"]}),/Unknown glyph/);
});
test("planning CLI never creates files and rejects export-only flags",()=>{
 const cwd=mkdtempSync(join(tmpdir(),"gc-keyline-plan-"));
 const script=fileURLToPath(new URL("../scripts/export-keyline-pack.mjs",import.meta.url));
 try{
  const run=args=>spawnSync(process.execPath,[script,"--plan",...args],{cwd,encoding:"utf8",timeout:15000});
  const valid=run(["--pack","finance"]);
  assert.equal(valid.status,0,valid.stderr);
  assert.equal(JSON.parse(valid.stdout).variants.length,8);
  for(const args of [[],["--pack","missing"],["--pack","finance","--out","new"],["--pack","finance","--variant","rounded-stroke"]]){
   assert.notEqual(run(args).status,0);
  }
  assert.equal(existsSync(join(cwd,"new")),false);
  assert.equal(existsSync(join(cwd,"unused-plan-output")),false);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
