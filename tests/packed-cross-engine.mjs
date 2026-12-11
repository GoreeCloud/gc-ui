#!/usr/bin/env node
/** Exact offline-installed package, pinned Linux browser binaries, no publication. */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {mkdtempSync,mkdirSync,readFileSync,rmSync,statSync,writeFileSync} from "node:fs";
import {readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,sep,extname,isAbsolute,dirname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {assertCleanGitCheckout} from "../scripts/source-checkout-provenance.mjs";
import {auditPackageExports,auditPackedBrandBoundary,auditPackedRuntimeBoundary,auditPackageInstallSafety} from "../scripts/package-audit.mjs";
import {digestInstalledFiles} from "../scripts/installed-file-digests.mjs";

const root=resolve(fileURLToPath(new URL("../",import.meta.url)));
const receipt=join(root,"qa/packed-cross-engine.json");
rmSync(receipt,{force:true});
for(const key of ["GC_PLAYWRIGHT_CORE_MODULE","GC_FIREFOX_BIN","GC_WEBKIT_BIN"]){
 const value=process.env[key];
 if(!value||!isAbsolute(value)||!statSync(value,{throwIfNoEntry:false})?.isFile())throw Error(key+" must point to an inspected, existing, absolute file");
}
const corePath=process.env.GC_PLAYWRIGHT_CORE_MODULE;
const coreMeta=JSON.parse(readFileSync(join(dirname(corePath),"package.json"),"utf8"));
assert.equal(coreMeta.name,"playwright-core");assert.equal(coreMeta.version,"1.64.1");
const core=await import(pathToFileURL(corePath).href);
const sourceCommit=assertCleanGitCheckout(root);
const pkg=JSON.parse(readFileSync(join(root,"package.json"),"utf8"));
auditPackageInstallSafety(pkg);
const temp=mkdtempSync(join(tmpdir(),"gc-ui-packed-cross-engine-"));
const npm=process.platform==="win32"?"npm.cmd":"npm";
const run=(args,cwd)=>execFileSync(npm,args,{cwd,encoding:"utf8",timeout:90000,maxBuffer:8*1024*1024,env:{...process.env,npm_config_audit:"false",npm_config_fund:"false"}});
let server;
try{
 const records=JSON.parse(run(["pack","--json","--ignore-scripts","--offline","--pack-destination",temp],root));
 assert.equal(records.length,1);const packed=records[0];
 assert.equal(packed.name,pkg.name);assert.equal(packed.version,pkg.version);
 const files=new Set(packed.files.map(f=>f.path));
 auditPackageExports(pkg,files);auditPackedBrandBoundary(files);auditPackedRuntimeBoundary(files);
 assert.equal(packed.filename, "goreecloud-ui-"+pkg.version+".tgz");
 const archive=join(temp,packed.filename);
 const integrity="sha512-"+createHash("sha512").update(readFileSync(archive)).digest("base64");
 assert.equal(integrity,packed.integrity);
 const consumer=join(temp,"consumer");mkdirSync(consumer);
 run(["install","--offline","--ignore-scripts","--no-audit","--no-fund","--package-lock=false","--prefix",consumer,archive],consumer);
 const lib=resolve(consumer,"node_modules","@goreecloud","ui");
 const installed=JSON.parse(readFileSync(join(lib,"package.json"),"utf8"));
 assert.equal(installed.name,pkg.name);assert.equal(installed.version,pkg.version);
 assert.deepEqual(installed.exports,pkg.exports);
 const digests=digestInstalledFiles(lib,packed.files);
 const fixture=readFileSync(join(root,"tests/packed-foundation.html"));
 const mime={".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml"};
 server=createServer(async(req,res)=>{
  try{
   if(req.method!=="GET"){res.writeHead(405);res.end();return}
   const p=new URL(req.url,"http://127.0.0.1").pathname;
   const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:; connect-src 'none';"};
   if(p==="/"){res.writeHead(200,{...headers,"Content-Type":"text/html; charset=utf-8"});res.end(fixture);return}
   const relative=decodeURIComponent(p.slice(5));
   if(!p.startsWith("/lib/")||!files.has(relative)||!(/^(src|assets|tokens)\//).test(relative)){res.writeHead(404);res.end();return}
   const path=resolve(lib,relative);if(!path.startsWith(lib+sep))throw Error("Unsafe path");
   res.writeHead(200,{...headers,"Content-Type":mime[extname(path)]||"application/octet-stream"});res.end(await readFile(path));
  }catch{if(!res.headersSent)res.writeHead(404);res.end()}
 });
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok)});
 const base="http://127.0.0.1:"+server.address().port;
 const engines={};
 for(const engine of ["firefox","webkit"]){
  const executablePath=process.env[engine==="firefox"?"GC_FIREFOX_BIN":"GC_WEBKIT_BIN"];
  const browser=await core[engine].launch({executablePath,headless:true,timeout:15000});
  try{
   const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce",serviceWorkers:"block"});
   try{
    const blocked=[],errors=[],failed=[];
    await ctx.route("**/*",route=>{if(new URL(route.request().url()).origin===base)return route.continue();blocked.push(route.request().url());return route.abort("blockedbyclient")});
    const page=await ctx.newPage();page.setDefaultTimeout(10000);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.status()>=400)failed.push(r.status())});
    const response=await page.goto(base+"/",{waitUntil:"domcontentloaded",timeout:15000});
    assert.equal(response?.status(),200);
    await page.waitForFunction(()=>["pass","fail"].includes(document.documentElement.dataset.gcPacked));
    assert.equal(await page.locator("#result").textContent(),"pass",engine+" installed fixture failed");
    // Exercise real viewport changes and native keyboard activation on the installed controller.
    await page.evaluate(async()=>{
     const {initAdaptivePane}=await import("@goreecloud/ui/adaptive-pane");
     const get=id=>document.getElementById("packed-"+id);
     const row=get("row"),pane=initAdaptivePane({primary:get("primary"),detail:get("detail"),back:get("back"),heading:get("heading"),returnTarget:()=>row,fallback:row});
     pane.setAvailable(true);row.addEventListener("click",()=>pane.showDetail());
    });
    const primary=page.locator("#packed-primary"),detail=page.locator("#packed-detail"),heading=page.locator("#packed-heading"),row=page.locator("#packed-row");
    assert.equal(await primary.isVisible(),true);assert.equal(await detail.isVisible(),false);
    await row.focus();await page.keyboard.press("Enter");
    await detail.waitFor({state:"visible"});
    assert.equal(await primary.isVisible(),false);assert.equal(await heading.evaluate(e=>e===document.activeElement),true);
    await page.setViewportSize({width:900,height:800});
    await primary.waitFor({state:"visible"});
    assert.equal(await detail.isVisible(),true);
    await page.setViewportSize({width:390,height:844});
    await primary.waitFor({state:"hidden"});
    await page.keyboard.press("Escape");
    await primary.waitFor({state:"visible"});
    assert.equal(await detail.isVisible(),false);assert.equal(await row.evaluate(e=>e===document.activeElement),true);
    assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);assert.deepEqual(failed,[]);
    engines[engine]={version:browser.version(),installedFixture:true,realViewportKeyboard:true};
    console.log(engine+" "+browser.version()+": installed package fixture and adaptive viewport/keyboard passed");
   }finally{await ctx.close()}
  }finally{await browser.close()}
 }
 assert.equal(assertCleanGitCheckout(root),sourceCommit);
 mkdirSync(dirname(receipt),{recursive:true});
 writeFileSync(receipt,JSON.stringify({schemaVersion:1,sourceCommit,packageName:pkg.name,packageVersion:pkg.version,archiveIntegrity:integrity,packedFileCount:digests.length,playwrightCoreVersion:coreMeta.version,engines},null,2)+"\n");
}finally{
 if(server){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}
 rmSync(temp,{recursive:true,force:true,maxRetries:12,retryDelay:150});
}
