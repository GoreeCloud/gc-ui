#!/usr/bin/env node
/**
 * Opt-in Firefox/WebKit workspace acceptance. Verified external Playwright Core and
 * browser paths are supplied by the operator; this repo installs nothing.
 * Unlike Chromium's CDP zoom acceptance, this checks ordinary CSS viewports.
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {existsSync,statSync} from "node:fs";
import {extname,resolve,sep,join,isAbsolute} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

const root=resolve(fileURLToPath(new URL("../",import.meta.url)));
const names=["GC_PLAYWRIGHT_CORE_MODULE","GC_FIREFOX_BIN","GC_WEBKIT_BIN"];
for(const name of names){
  const value=process.env[name];
  if(!value||!isAbsolute(value)||!existsSync(value)||!statSync(value).isFile()){
    throw Error(name+" must point to an inspected, existing, absolute file. "+
      "See docs/CROSS_ENGINE_BROWSER_QA.md; no browsers are downloaded.");
  }
}
const core=await import(pathToFileURL(process.env.GC_PLAYWRIGHT_CORE_MODULE).href);
for(const engine of ["firefox","webkit"]) {
  assert.equal(typeof core[engine]?.launch,"function",
    "Supplied Playwright Core does not expose "+engine);
}

const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",".svg":"image/svg+xml",
  ".json":"application/json; charset=utf-8"};
const server=createServer(async(req,res)=>{
  try {
    if(req.method!=="GET"){res.writeHead(405);res.end();return;}
    const path=new URL(req.url,"http://127.0.0.1").pathname;
    const name=path==="/lab/"?"lab/index.html":decodeURIComponent(path.slice(1));
    if(!/^(lab|src|assets|tests)\//.test(name)){res.writeHead(404);res.end();return;}
    const file=resolve(root,name);
    if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
    const bytes=await readFile(file);
    res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream",
      "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(bytes);
  }catch{res.writeHead(404);res.end("Not found");}
});
const opened=new Promise((ok,fail)=>{
  server.once("error",fail);server.listen(0,"127.0.0.1",ok);
});
await opened;
const base="http://127.0.0.1:"+server.address().port;
const shots=join(root,"qa/workspace-portable");
await mkdir(shots,{recursive:true});
import {verifyWorkspacePreview} from "./browser-workspace-preview.mjs";
try{
 for(const engine of ["firefox","webkit"]){
  const browser=await core[engine].launch({executablePath:process.env[engine==="firefox"?"GC_FIREFOX_BIN":"GC_WEBKIT_BIN"],headless:true});
  try{
   const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:900}});
   try{
    const errors=[],blocked=[];
    await ctx.route("**/*",r=>{if(r.request().url().startsWith(base+"/")&&r.request().method()==="GET")return r.continue();blocked.push(r.request().url().split(":")[0]);return r.abort("blockedbyclient")});
    const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
    const dir=join(shots,"pane-"+engine);await mkdir(dir,{recursive:true});
    const adapter={
     setViewport:async(w,h,options={})=>{await page.setViewportSize({width:w,height:h});await page.emulateMedia({colorScheme:options.dark?"dark":"light",reducedMotion:options.reducedMotion?"reduce":"no-preference",forcedColors:options.forcedColors?"active":"none"});},
     navigate:async url=>{await page.goto(url);await page.waitForFunction(()=>document.body.dataset.workspaceReady==="true");},
     evaluate:async code=>page.evaluate(code),
     screenshot:async path=>page.screenshot({path}),
     pressFamilyKey:async key=>page.keyboard.press(key)
    };
    await verifyWorkspacePreview({browser:adapter,base,directory:dir,join});
    assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
    console.log(engine+" "+browser.version()+": four workspace cases plus reciprocal breakpoint/keyboard passed; no page errors or blocked requests");
   }finally{await ctx.close()}
  }finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
