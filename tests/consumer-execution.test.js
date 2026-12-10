import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,realpathSync,mkdirSync,writeFileSync,rmSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,dirname} from "node:path";
import {gitBlobSha} from "../scripts/consumer-conformance.mjs";
import {validateSource,snapshotBuild,unchanged} from "../scripts/run-consumer-execution.mjs";

function fixture(t){
 const root=mkdtempSync(join(realpathSync(tmpdir()),"gc-execution-test-"));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const files=[];
 for(const [path,value] of [["package.json","{}"],["package-lock.json","{}"],["scripts/content-first-render.mjs","// inert fixture"],["src/main.tsx","// inert source"]]){
   const b=Buffer.from(value);mkdirSync(dirname(join(root,path)),{recursive:true});writeFileSync(join(root,path),b);files.push({path,blobSha:gitBlobSha(b),bytes:b.length});
 }
 return {root,manifest:{schema:"gc.consumer-execution-inputs.v1",contractId:"database-web-phase15",repository:"GoreeCloud/database",sourceSha:"a".repeat(40),sourceRoot:"apps/web",harnessPath:"scripts/content-first-render.mjs",build:"typescript-vite",files}};
}
test("complete source inventory binds exact bytes and permitted generated paths",t=>{
 const {root,manifest}=fixture(t);const before=validateSource(root,manifest);
 assert.equal(before.length,4);assert.match(before[0].sha256,/^[0-9a-f]{64}$/);
 mkdirSync(join(root,"dist"));writeFileSync(join(root,"dist/index.html"),"generated");
 unchanged(before,validateSource(root,manifest),"Source");
});
test("reject source modification, missing entry, untracked configuration and symbolic link",t=>{
 const {root,manifest}=fixture(t);const p=join(root,"src/main.tsx");
 writeFileSync(p,"modified");assert.throws(()=>validateSource(root,manifest),/Source mismatch/);
 writeFileSync(p,"// inert source");writeFileSync(join(root,".env"),"synthetic");
 assert.throws(()=>validateSource(root,manifest),/Unexpected source inventory/);
 rmSync(join(root,".env"));rmSync(p);assert.throws(()=>validateSource(root,manifest),/Unexpected source inventory/);
 symlinkSync("../package.json",p);assert.throws(()=>validateSource(root,manifest),/regular file/);
});
test("reject malformed or duplicate manifest source entries",t=>{
 const {root,manifest}=fixture(t);const f=manifest.files[0];manifest.files[1]=f;
 assert.throws(()=>validateSource(root,manifest),/Invalid source entry/);
 manifest.files[1]={...f,path:"../outside"};
 assert.throws(()=>validateSource(root,manifest),/Invalid source entry/);
});
test("build inventory detects changed or unexpected artifacts",t=>{
 const {root}=fixture(t);const d=join(root,"dist");mkdirSync(d);
 writeFileSync(join(d,"index.html"),"<html>");
 assert.throws(()=>snapshotBuild(d),/Missing build outputs/);
 writeFileSync(join(d,"app.js"),"// build");const before=snapshotBuild(d);
 assert.equal(before.length,2);unchanged(before,snapshotBuild(d),"Build");
 writeFileSync(join(d,"app.js"),"// changed");assert.throws(()=>unchanged(before,snapshotBuild(d),"Build"),/Build changed/);
});

test("Calendar adapter recognizes only its explicit repository, root and build plan",t=>{
 const {root,manifest}=fixture(t); Object.assign(manifest,{contractId:"calendar-web-phase10",repository:"GoreeCloud/calendar",sourceRoot:"web-client",build:"vite"});
 assert.equal(validateSource(root,manifest).length,4);
 manifest.build="typescript-vite";assert.throws(()=>validateSource(root,manifest),/Unsupported execution manifest/);
 manifest.build="vite";manifest.repository="GoreeCloud/database";assert.throws(()=>validateSource(root,manifest),/Unsupported execution manifest/);
});
