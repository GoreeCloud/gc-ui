import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import * as preview from "../experimental/workspace/src/index.js";
const root=new URL("../",import.meta.url);
const dir=new URL("experimental/workspace/",root);
const read=(base,path)=>JSON.parse(readFileSync(new URL(path,base),"utf8"));
test("private preview package has a complete typed export map and no dependencies",()=>{
 const pkg=read(dir,"package.json"),stable=read(root,"package.json");
 assert.equal(pkg.private,true);assert.equal(pkg.license,"MIT");
 assert.equal(pkg.dependencies,undefined);assert.equal(pkg.devDependencies,undefined);
 assert.deepEqual(Object.keys(pkg.exports),[".","./charts","./comparison","./receipts"]);
 for(const entry of Object.values(pkg.exports)){
  for(const path of [entry.types,entry.default])assert.ok(existsSync(new URL(path,dir)),path);
  const result=spawnSync(process.execPath,["--check",fileURLToPath(new URL(entry.default,dir))],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr);
 }
 assert.equal(stable.version,"1.0.0");
 assert.ok(!JSON.stringify(stable.exports).includes("workspace"));
 assert.ok(!stable.files.some(x=>x.includes("experimental")));
 assert.equal(typeof preview.renderComparison,"function");assert.equal(typeof preview.applyReceipt,"function");
});
test("preview package is self-contained and root entry can be imported without DOM",()=>{
 const value=preview.chartData([1,2,3,4,5,6,7]);assert.equal(value.total,28);
 assert.deepEqual(preview.beginReceipt("demo"),{operationId:"demo",revision:0,state:"review",evidenceId:null,done:null,total:null});
 assert.equal(readFileSync(new URL("LICENSE",dir),"utf8"),readFileSync(new URL("LICENSE",root),"utf8"));
});
