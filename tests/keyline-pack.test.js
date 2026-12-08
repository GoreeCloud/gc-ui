import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {buildKeylinePack,validatePacks,writeKeylinePack,parseArguments} from "../scripts/export-keyline-pack.mjs";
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
