#!/usr/bin/env node
/**
 * Opt-in Firefox/WebKit progress acceptance. Verified external Playwright Core and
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
const shots=join(root,"qa/progress-portable");
await mkdir(shots,{recursive:true});
try {
 for(const engine of ["firefox","webkit"]){
  const browser=await core[engine].launch({executablePath:process.env[engine==="firefox"?"GC_FIREFOX_BIN":"GC_WEBKIT_BIN"],headless:true});
  try{
   for(const forcedColors of ["none","active"]){
    const ctx=await browser.newContext({viewport:{width:320,height:760},forcedColors,serviceWorkers:"block"});
    try{
     const errors=[],blocked=[];await ctx.route("**/*",r=>{if(r.request().url().startsWith(base+"/")&&r.request().method()==="GET")return r.continue();blocked.push(r.request().method());return r.abort("blockedbyclient")});
     const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));await page.goto(base+"/lab/badges.html");
     await page.locator("#progress-examples progress").first().waitFor();
     const result=await page.evaluate(async()=>{
      const {createTaskProgress}=await import("/src/feedback.js");
      const region=document.querySelector("#progress-examples");
      region.replaceChildren(...[{label:"Empty measurement",done:0,total:10},{label:"Partial measurement",done:3,total:10},{label:"Confirmed complete",done:10,total:10,phase:"complete",confirmed:true},{label:"Unknown measurement"}].map(c=>createTaskProgress(c)));
      region.scrollIntoView({block:"center",behavior:"instant"});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
      return {forced:matchMedia("(forced-colors:active)").matches,positions:[...region.querySelectorAll("progress")].map(p=>p.position),patterns:[...region.querySelectorAll("progress")].map(p=>getComputedStyle(p).backgroundImage.includes("repeating-linear-gradient")),outlines:[...region.querySelectorAll("progress")].map(p=>getComputedStyle(p).borderTopWidth),overflow:document.documentElement.scrollWidth>innerWidth+1};
     });
     assert.deepEqual(result.positions,[0,.3,1,-1]);assert.equal(result.overflow,false);
     assert.equal(result.forced,forcedColors==="active",engine+" forced-colors emulation unavailable");
     if(result.forced){assert.deepEqual(result.patterns,[false,false,false,true]);assert.deepEqual(result.outlines,["1px","1px","1px","1px"]);}
     for(const name of ["Empty measurement","Partial measurement","Confirmed complete","Unknown measurement"])assert.equal(await page.getByRole("progressbar",{name,exact:true}).count(),1);
     await page.screenshot({path:join(shots,"gc-ui-progress-"+engine+"-"+forcedColors+".png")});
     assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);console.log(engine,browser.version(),forcedColors,JSON.stringify(result));
    }finally{await ctx.close()}
   }
  }finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
