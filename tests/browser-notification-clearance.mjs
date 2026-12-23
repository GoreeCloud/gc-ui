// Notifications must not cover the floating bottom bar. Runs in an already installed Playwright browser.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,join,sep} from "node:path";
import {pathToFileURL} from "node:url";
const root=process.cwd(),modulePath=process.env.GC_PLAYWRIGHT_MODULE,engine=process.env.GC_NOTICE_ENGINE||"chromium",shots=process.env.GC_NOTICE_SCREENSHOTS;
if(!modulePath?.startsWith("/"))throw Error("Supply an absolute inspected Playwright module");
assert.ok(["chromium","firefox","webkit"].includes(engine));
if(shots)await mkdir(shots,{recursive:true});
const page0=`<!doctype html><html lang="en" data-gc-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Notification clearance</title>
<link rel="stylesheet" href="/src/tokens.css"><link rel="stylesheet" href="/src/components.css"><link rel="stylesheet" href="/src/glass.css">
<body class="gc-app"><main class="gc-container gc-bottom-nav-content"><p>Sample page</p></main>
<nav id="bar" class="gc-bottom-nav" aria-label="Main"><a class="gc-bottom-nav__link" href="#home" aria-current="page"><gc-icon name="home"></gc-icon><span>Home</span></a><a class="gc-bottom-nav__link" href="#files"><gc-icon name="folder"></gc-icon><span>Files</span></a><a class="gc-bottom-nav__link" href="#settings"><gc-icon name="settings"></gc-icon><span>Settings</span></a></nav>
<div id="region" class="gc-toast-region" data-gc-toasts></div><script type="module" src="/src/elements.js"></script></body></html>`;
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
const LONG="Backup automation is in development. Your files stay where they are, and nothing was changed on this device. ".repeat(6);
// bar: how the bottom bar is set up. lifted: the notification must clear it.
const cases=[
 {name:"phone",size:[390,844],lifted:true},
 {name:"phone-dark-rtl",size:[390,844],dark:true,rtl:true,lifted:true},
 {name:"small-phone-large-text",size:[320,640],scale:2,lifted:true},
 {name:"phone-long-message",size:[390,844],text:LONG,count:3,lifted:true},
 {name:"landscape-phone",size:[844,390],count:3,lifted:true},
 {name:"tablet",size:[820,1000],lifted:true},
 {name:"small-desktop",size:[1200,800],lifted:true},
 {name:"wide-desktop",size:[1440,900],lifted:false},
 {name:"phone-no-bar",size:[390,844],bar:"none",lifted:false},
 {name:"phone-hidden-bar",size:[390,844],bar:"hidden",lifted:false},
 {name:"phone-window-bar",size:[390,844],bar:"window",lifted:false},
 {name:"phone-extreme-text",size:[320,480],scale:4,extreme:true}
];
let browser;
try{
 browser=await core[engine].launch({headless:true,...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});
 console.log(engine,browser.version());
 for(const c of cases){
  const [width,height]=c.size,context=await browser.newContext({viewport:{width,height},colorScheme:c.dark?"dark":"light",reducedMotion:"reduce",serviceWorkers:"block"});
  try{
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(5000);page.on("pageerror",e=>errors.push(e.message));
   await page.goto(base+"/");
   await page.evaluate(async c=>{
    const html=document.documentElement,bar=document.getElementById("bar");
    if(c.dark)html.dataset.gcTheme="dark";if(c.rtl)html.dir="rtl";if(c.scale)html.style.fontSize=c.scale*100+"%";
    if(c.bar==="none")bar.remove();if(c.bar==="hidden")bar.style.display="none";
    if(c.bar==="window"){const w=document.createElement("section");w.className="gc-window gc-window--app-shell";bar.classList.add("gc-bottom-nav--window");w.append(bar);document.querySelector("main").append(w);}
    const {toast}=await import("/src/elements.js");
    for(let i=0;i<(c.count||1);i++)toast(c.text||"Photo saved to your library.",{region:document.getElementById("region"),duration:0});
   },c);
   // Layout settles at its own pace on a busy machine: retry until the checks hold, for at most five seconds.
   const settle=async check=>{const end=Date.now()+5000;for(;;){try{return await check();}catch(error){if(error.code!=="ERR_ASSERTION"||Date.now()>end)throw error;await page.waitForTimeout(50);}}};
   const note=engine+" "+c.name+" ";
   await settle(async()=>{
    const m=await page.evaluate(()=>{const box=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};},r=document.getElementById("region"),b=document.getElementById("bar");
     return {region:box(r),bar:b&&b.getBoundingClientRect().height?box(b):null,view:innerHeight,wide:document.documentElement.scrollWidth-innerWidth};});
    const at=note+JSON.stringify(m);
    assert.ok(m.region.top>=0&&m.region.bottom<=m.view&&m.region.left>=0&&m.region.right<=width,"stays on screen "+at);
    assert.ok(m.wide<=1,"no sideways scrolling "+at);
    if(c.lifted){const gap=m.bar.top-m.region.bottom;assert.ok(gap>=8&&gap<=20,"sits just above the bar "+at);}
    if(c.lifted===false)assert.ok(Math.abs(m.view-m.region.bottom-24)<=1,"keeps its usual place "+at);
    if(c.lifted===false&&m.bar&&c.bar!=="window")assert.ok(m.region.left>=m.bar.right||m.region.right<=m.bar.left,"beside the bar "+at);
    if(c.extreme)assert.ok(m.region.bottom-m.region.top>=100,"keeps room to read at extreme text sizes "+at);
   });
   const shadows=()=>page.evaluate(()=>[getComputedStyle(document.querySelector(".gc-toast")).boxShadow,getComputedStyle(document.getElementById("region")).filter]);
   await settle(async()=>{const [box,stack]=await shadows();assert.equal(box,"none",note+"a clipped shadow would show gray corners");assert.match(stack,/drop-shadow/);});
   if(shots){await page.waitForTimeout(300);await page.screenshot({path:join(shots,engine+"-"+c.name+".png")});}
   await page.evaluate(()=>{document.documentElement.dataset.gcContrast="more";});
   await settle(async()=>assert.deepEqual(await shadows(),["none","none"],note+"no shadow with more contrast"));
   // The bar must still take a real click, and every notification must still close.
   if(c.lifted){await page.locator("#bar a").nth(1).click();assert.equal(new URL(page.url()).hash,"#files",note);}
   for(let i=c.count||1;i>0;i--)await page.locator("#region button").first().click();
   assert.equal(await page.locator(".gc-toast").count(),0,note);
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 console.log(engine+" notifications stay clear of the bottom bar: "+cases.length+" layouts passed");
}finally{await browser?.close();server.close();}
