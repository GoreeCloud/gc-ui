// The app-wide frosted glass switch in a real browser. Runs in an already installed Playwright browser.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,join,sep} from "node:path";
import {pathToFileURL} from "node:url";
const root=process.cwd(),modulePath=process.env.GC_PLAYWRIGHT_MODULE,engine=process.env.GC_GLASS_ENGINE||"chromium",shots=process.env.GC_GLASS_SCREENSHOTS;
if(!modulePath?.startsWith("/"))throw Error("Supply an absolute inspected Playwright module");
assert.ok(["chromium","firefox","webkit"].includes(engine));
if(shots)await mkdir(shots,{recursive:true});
// Invented photos: plain shapes, so the blur has something to work on.
const hues=[["#F2994A","#EB5757"],["#2D9CDB","#6FCF97"],["#9B51E0","#F2C94C"],["#219653","#F2F2F2"],["#EB5757","#2F80ED"],["#111111","#F2C94C"],["#56CCF2","#BB6BD9"],["#F2F2F2","#333333"]];
const photo=([a,b],i)=>`<div class="photo" style="background:radial-gradient(circle at ${25+i*7%50}% 30%,${b} 0 28%,transparent 29%),linear-gradient(${40+i*35}deg,${a},${b})"></div>`;
const page0=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Frosted glass</title>
<link rel="stylesheet" href="/src/tokens.css"><link rel="stylesheet" href="/src/components.css"><link rel="stylesheet" href="/src/glass.css">
<style>.photos{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-block:20px}.photo{aspect-ratio:1;border-radius:18px}.row{display:flex;justify-content:space-between;align-items:center;gap:16px}.row label{flex:1;justify-content:space-between}</style>
<body class="gc-app"><main class="gc-container gc-bottom-nav-content"><h1 class="gc-title">Photos</h1>
<div class="row"><label class="gc-switch"><span>Frosted glass</span><input id="glass" type="checkbox" role="switch"></label></div>
<article class="gc-card" id="card">Pages stay solid.</article>
<div class="photos">${[...hues,...hues].map(photo).join("")}</div></main>
<nav id="bar" class="gc-bottom-nav" aria-label="Main"><a class="gc-bottom-nav__link" href="#photos" aria-current="page"><gc-icon name="home"></gc-icon><span>Photos</span></a><a class="gc-bottom-nav__link" href="#files"><gc-icon name="folder"></gc-icon><span>Files</span></a><a class="gc-bottom-nav__link" href="#settings"><gc-icon name="settings"></gc-icon><span>Settings</span></a></nav>
<dialog id="ask" class="gc-dialog"><h2 class="gc-heading">Move to Trash?</h2><p>You can bring this photo back for 30 days. <a class="gc-link" href="#more">Learn more</a></p><div class="gc-dialog__actions"><button class="gc-button gc-button--quiet">Cancel</button><button class="gc-button">Move to Trash</button></div></dialog>
<div id="inner" class="gc-app" data-gc-theme="light" data-gc-glass="off" data-gc-transparency="reduce"><div class="gc-lens" id="inner-lens">Separate app</div></div>
<script type="module">import {createThemeController} from "/src/theme.js";import {defineCustomElements} from "/src/elements.js";defineCustomElements();
const theme=createThemeController(document.documentElement,{mode:"auto",accent:"lagoon",glass:"off"}),box=document.getElementById("glass");
box.addEventListener("change",()=>theme.update({glass:box.checked?"on":"off"}));window.theme=theme;document.documentElement.dataset.ready="yes";</script></body></html>`;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(path==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(page0);return;}
  const file=resolve(root,"."+path);
  if(req.method!=="GET"||!/^\/(src|assets)\//.test(path)||!file.startsWith(root+sep))throw Error();
  const data=await readFile(file);res.writeHead(200,{"Content-Type":{".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"}[extname(file)]||"application/octet-stream"});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const base="http://127.0.0.1:"+server.address().port,core=await import(pathToFileURL(modulePath).href);
// How each part is painted: how much shows through, and whether it is blurred. A canvas reads any color notation.
const look=page=>page.evaluate(()=>{
 const dot=Object.assign(document.createElement("canvas"),{width:1,height:1}).getContext("2d",{willReadFrequently:true});
 const alpha=c=>{dot.clearRect(0,0,1,1);dot.fillStyle=c;dot.fillRect(0,0,1,1);return dot.getImageData(0,0,1,1).data[3]/255;};
 return Object.fromEntries(["bar","ask","card","inner-lens"].map(id=>{const s=getComputedStyle(document.getElementById(id)),f=s.backdropFilter||s.webkitBackdropFilter||"none";
  return [id,{solid:Math.round(alpha(s.backgroundColor)*100),blur:f!=="none"}];}));});
// A theme change reaches the screen one frame later, and a busy machine needs longer.
const settle=async check=>{const end=Date.now()+5000;for(;;){try{return await check();}catch(error){if(error.code!=="ERR_ASSERTION"||Date.now()>end)throw error;await new Promise(ok=>setTimeout(ok,30));}}};
const SOLID={solid:100,blur:false};
let browser;
try{
 browser=await core[engine].launch({headless:true,...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});
 console.log(engine,browser.version());
 for(const colorScheme of ["light","dark"]){
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme,reducedMotion:"reduce",serviceWorkers:"block"});
  try{
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage(),errors=[],note=engine+" "+colorScheme+" ";page.setDefaultTimeout(5000);page.on("pageerror",e=>errors.push(e.message));
   const shot=async name=>{if(shots){await page.waitForTimeout(250);await page.screenshot({path:join(shots,[engine,colorScheme,name].join("-")+".png")});}};
   await page.goto(base+"/");await page.waitForSelector("html[data-ready]");
   await page.evaluate(()=>scrollTo(0,330));
   await settle(async()=>{const now=await look(page);for(const part of ["bar","ask","card"])assert.deepEqual(now[part],SOLID,note+"off: "+part);});
   await shot("off");
   // The switch works with the keyboard, and at once.
   await page.locator("#glass").focus({preventScroll:true});await page.keyboard.press("Space");
   await settle(async()=>{const now=await look(page);
   assert.ok(now.bar.blur&&Math.abs(now.bar.solid-72)<=1,note+"on: bar "+JSON.stringify(now));
   assert.ok(now.ask.blur&&Math.abs(now.ask.solid-88)<=1,note+"on: dialog "+JSON.stringify(now));
   assert.deepEqual(now.card,SOLID,note+"cards never become glass");
   assert.deepEqual(now["inner-lens"],SOLID,note+"a separate app on the same page keeps its own choice");});
   await page.evaluate(()=>scrollTo(0,330));await shot("on");
   await page.evaluate(()=>document.getElementById("ask").showModal());await shot("dialog");await page.evaluate(()=>document.getElementById("ask").close());
   // Someone who asks for more contrast, less transparency or system colors gets a solid app.
   for(const change of [{contrast:"more"},{transparency:"reduce"},{glass:"off"}]){
    await page.evaluate(change=>theme.update(change),change);
    await settle(async()=>{const now=await look(page);for(const part of ["bar","ask"])assert.deepEqual(now[part],SOLID,note+JSON.stringify(change)+" "+part);});
    await page.evaluate(()=>theme.update({glass:"on",contrast:"normal",transparency:"auto"}));
    await settle(async()=>assert.ok((await look(page)).bar.blur,note+"comes back"));
   }
   if(engine==="chromium"){
    const device=await context.newCDPSession(page);
    for(const feature of [{name:"prefers-reduced-transparency",value:"reduce"},{name:"prefers-contrast",value:"more"},{name:"forced-colors",value:"active"}]){
     await device.send("Emulation.setEmulatedMedia",{features:[feature,{name:"prefers-color-scheme",value:colorScheme}]});
     await settle(async()=>{const now=await look(page);for(const part of ["bar","ask"])assert.deepEqual(now[part],SOLID,note+feature.name+" "+part);});
    }
    await device.send("Emulation.setEmulatedMedia",{features:[]});
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 console.log(engine+" frosted glass: on, off and every solid fallback passed in light and dark");
}finally{await browser?.close();server.close();}
