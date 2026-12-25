// The scroll frame that keeps a bottom bar still, in a real browser. Runs in an already installed Playwright browser.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,sep} from "node:path";
import {pathToFileURL} from "node:url";
const root=process.cwd(),modulePath=process.env.GC_PLAYWRIGHT_MODULE,engine=process.env.GC_FRAME_ENGINE||"chromium";
if(!modulePath?.startsWith("/"))throw Error("Supply an absolute inspected Playwright module");
assert.ok(["chromium","firefox","webkit"].includes(engine));
// The three places an app may put the class: its root element, the content beside the bar, or the body.
const places={app:["","gc-scroll-frame",""],content:["","","gc-scroll-frame"],body:["gc-scroll-frame","",""],none:["","",""]};
const html=place=>{const [body,app,main]=places[place];return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scroll frame</title>
<link rel="stylesheet" href="/src/tokens.css"><link rel="stylesheet" href="/src/components.css"><style>body{margin:0}</style>
<body class="gc-app ${body}"><div class="gc-app ${app}"><main class="gc-container gc-bottom-nav-content ${main}">${Array.from({length:60},(_,k)=>`<p id="row${k}"><a href="#row${k}">Row ${k}</a></p>`).join("")}</main>
<nav id="bar" class="gc-bottom-nav" aria-label="Main"><a class="gc-bottom-nav__link" href="#row0" aria-current="page"><span>Home</span></a><a class="gc-bottom-nav__link" href="#row40"><span>Files</span></a></nav>
<div class="gc-toast-region" id="notices"><div class="gc-toast">Saved</div></div></div></body></html>`;};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,"http://127.0.0.1").pathname,place=path.slice(1);
  if(Object.hasOwn(places,place)){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html(place));return;}
  const file=resolve(root,"."+path);
  if(req.method!=="GET"||!path.startsWith("/src/")||!path.endsWith(".css")||!file.startsWith(root+sep))throw Error();
  const data=await readFile(file);res.writeHead(200,{"Content-Type":"text/css"});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const base="http://127.0.0.1:"+server.address().port,core=await import(pathToFileURL(modulePath).href);
// Scrolls whatever can scroll to its end and reports what moved.
const measure=()=>{
 const page=document.documentElement,frame=document.querySelector(".gc-scroll-frame"),bar=document.getElementById("bar"),place=()=>Math.round(bar.getBoundingClientRect().bottom);
 const before=place(),notice=()=>Math.round(bar.getBoundingClientRect().top-document.querySelector(".gc-toast").getBoundingClientRect().bottom),gap=notice();
 scrollTo(0,1e6);const pageMoved=scrollY>0;if(frame)frame.scrollTop=1e6;
 const seen={page:pageMoved,frame:Boolean(frame&&frame.scrollTop>0),bar:place()-before,lastRowClear:document.getElementById("row59").getBoundingClientRect().bottom<=bar.getBoundingClientRect().top,noticeMoved:notice()-gap,sideways:page.scrollWidth>page.clientWidth};
 scrollTo(0,0);if(frame)frame.scrollTop=0;return seen;
};
const STILL={page:false,frame:true,bar:0,lastRowClear:true,noticeMoved:0,sideways:false},USUAL={...STILL,page:true,frame:false};
let browser;
try{
 browser=await core[engine].launch({headless:true,...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});
 console.log(engine,browser.version());
 for(const [size,phone] of [[{width:390,height:844},true],[{width:320,height:568},true],[{width:1280,height:800},false]]){
  const context=await browser.newContext({viewport:size,reducedMotion:"reduce",serviceWorkers:"block"});
  try{
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage();page.setDefaultTimeout(5000);
   for(const place of Object.keys(places)){
    const note=[engine,size.width,place].join(" ");await page.goto(base+"/"+place);
    const seen=await page.evaluate(measure),still=phone&&place!=="none";
    assert.deepEqual(seen,still?STILL:USUAL,note);
    // A link to a part of the page still arrives, and the keyboard still scrolls to what it reaches.
    await page.evaluate(()=>{location.hash="#row40";});
    await page.waitForFunction(()=>{const r=document.getElementById("row40").getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight;});
    await page.evaluate(()=>document.querySelector("#row5 a").focus());
    await page.waitForFunction(()=>{const r=document.querySelector("#row5 a").getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight;});
    if(still)assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector(".gc-scroll-frame")).overscrollBehaviorY),"none",note);
    // Paper has no frame: every row is printed.
    await page.emulateMedia({media:"print"});
    assert.equal(await page.evaluate(()=>{const f=document.querySelector(".gc-scroll-frame");return !f||getComputedStyle(f).position==="static"||getComputedStyle(f).position==="relative";}),true,note+" print");
    await page.emulateMedia({media:null});
   }
  }finally{await context.close();}
 }
 if(engine!=="firefox"){
  const tablet=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,reducedMotion:"reduce",serviceWorkers:"block"});
  try{const page=await tablet.newPage();await page.goto(base+"/app");if(await page.evaluate(()=>matchMedia("(pointer:coarse)").matches))assert.deepEqual(await page.evaluate(measure),STILL,engine+" tablet");}finally{await tablet.close();}
 }
 console.log(engine+" scroll frame: the page and the bar stay still, content scrolls, links, focus, notifications and print work");
}finally{await browser?.close();server.close();}
