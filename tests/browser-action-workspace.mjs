// Opt-in actual browser verification using an already installed Playwright module.
import assert from "node:assert/strict";
import {ATLAS} from "../lab/theme-atlas.js";
import {themeKey} from "../lab/theme-continuum.js";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {pathToFileURL} from "node:url";
const root=process.cwd(), modulePath=process.env.GC_PLAYWRIGHT_MODULE;
if(!modulePath?.startsWith("/"))throw Error("Supply an absolute inspected Playwright module");
const core=await import(pathToFileURL(modulePath).href);
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,"http://127.0.0.1").pathname;
  if(req.method!=="GET"||!/^\/(lab|src|assets)\//.test(pathname))throw Error();
  const file=resolve(root,"."+pathname);
  if(!file.startsWith(root+sep))throw Error();
  const data=await readFile(file);res.writeHead(200,{"Content-Type":{".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"}[extname(file)]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const base="http://127.0.0.1:"+server.address().port;
const engine=process.env.GC_ACTION_ENGINE||"chromium";
assert.ok(["chromium","firefox","webkit"].includes(engine));
const shots=process.env.GC_ACTION_SCREENSHOTS;
if(shots)await mkdir(shots,{recursive:true});
const pulseShots=process.env.GC_PULSE_SCREENSHOTS;
if(pulseShots)await mkdir(pulseShots,{recursive:true});
const trailShots=process.env.GC_TRAIL_SCREENSHOTS;
if(trailShots)await mkdir(trailShots,{recursive:true});
const atlasShots=process.env.GC_ATLAS_SCREENSHOTS;
if(atlasShots)await mkdir(atlasShots,{recursive:true});
const themeContinuumShots=process.env.GC_THEME_CONTINUUM_SCREENSHOTS;
if(themeContinuumShots)await mkdir(themeContinuumShots,{recursive:true});
let browser;
try{
 browser=await core[engine].launch({headless:true, ...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});
 console.log(engine,browser.version());
 const cases=[["desktop",1100,780,"light",false,1],["phone",390,844,"dark",false,1],["rtl-large",390,844,"light",true,2]];
 for(const [name,width,height,colorScheme,rtl,scale] of cases){
  const context=await browser.newContext({viewport:{width,height},colorScheme,reducedMotion:"reduce",serviceWorkers:"block"});
  try{
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage(),errors=[]; page.setDefaultTimeout(5000);
   page.on("pageerror",e=>errors.push(e.message));
   assert.equal((await page.goto(base+"/lab/action-workspace.html")).status(),200);
   await page.locator("#row-navigation").waitFor();
   const trailPrevious=page.locator("#history-status"),trailNext=page.locator("#history-redo");
   assert.equal(await trailPrevious.textContent(),"Nothing to undo");
   assert.equal(await trailNext.isVisible(),false);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(await noOverflow(),name+" document overflow");
   assert.ok(await page.evaluate(()=>{const edge=n=>{const r=n.getBoundingClientRect();return document.documentElement.dir==="rtl"?r.right:r.left;},all=edge(document.querySelector("#select-all"));return [...document.querySelectorAll(".aw-item input")].every(n=>Math.abs(edge(n)-all)<=1);}),"row checkboxes must line up with Select all");
   const mark=page.locator('.aw-tools [data-aw-action="review.mark"]'),reopen=page.locator('.aw-tools [data-aw-action="review.reopen"]');
   // There is no Refresh button. The queue updates by itself, here because the network is back.
   assert.equal(await page.locator('button:not([data-gc-command])').evaluateAll(all=>all.filter(b=>b.id!=="cancel-refresh"&&/refresh|reload/i.test(b.textContent+(b.getAttribute("aria-label")||""))).length),0);
   const update=()=>page.evaluate(()=>{dispatchEvent(new Event("online"));}),refreshState=()=>page.locator('#action-dialog [data-gc-command="review.refresh"]').getAttribute("aria-disabled");
   const dialog=page.locator("#action-dialog"), menu=page.locator("#action-menu");
   assert.equal(await mark.getAttribute("aria-disabled"),"true");
   await page.locator("#row-navigation").check();
   await page.locator("#row-motion").check();
   assert.equal(await mark.getAttribute("aria-disabled"),"false");
   // Theme changes must not reconstruct the workflow or lose its selection.
   const theme=page.locator(".aw-theme"),family=page.locator("#atlas-family"),mode=page.locator("#atlas-mode");
   const themeSummary=page.locator(".aw-theme > summary");
   const readTokens=()=>page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(["canvas","surface","surface-tonal","text","text-soft","outline","outline-soft","lens-solid","lens-fill","focus-ring","brand","positive","warning","negative","wcn-crimson"].map(k=>[k,s.getPropertyValue("--gc-"+k).trim()]));});
   const baseline=await readTokens();
   assert.deepEqual(await family.locator("option").evaluateAll(nodes=>nodes.map(n=>n.value)),["default",...Object.keys(ATLAS)]);
   const invariant=["brand","positive","warning","negative","wcn-crimson"];
   const unchanged=async()=>{assert.equal(await page.locator("#row-navigation").isChecked(),true);assert.equal(await page.locator("#row-motion").isChecked(),true);assert.equal(await mark.getAttribute("aria-disabled"),"false");assert.equal(await page.locator("#review-count").textContent(),"0 of 5 reviewed");};
   await themeSummary.focus();await page.keyboard.press("Enter");assert.equal(await theme.getAttribute("open"),"");
   for(const [key,palette] of Object.entries(ATLAS)){
    await family.selectOption(key);
    for(const appearance of ["light","dark"]){
     await mode.selectOption(appearance);
     const actual=await readTokens();
     for(const [role,value] of Object.entries(palette[appearance]))assert.equal(actual[role],value,key+" "+appearance+" "+role);

     const rgb=hex=>"rgb("+hex.slice(1).match(/../g).map(v=>parseInt(v,16)).join(", ")+")";
     const expected=[actual.canvas,actual.surface,actual["surface-tonal"],actual.brand].map(rgb);
     await page.waitForFunction(expected=>[...document.querySelectorAll(".aw-theme-spectrum i")].every((n,i)=>getComputedStyle(n).backgroundColor===expected[i]),expected);
     const swatches=await page.locator(".aw-theme-spectrum i").evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
     assert.deepEqual(swatches,expected);
     await unchanged();assert.ok(await noOverflow(),key+" "+appearance+" overflow");
     if(atlasShots)await page.screenshot({path:resolve(atlasShots,engine+"-"+name+"-"+key+"-"+appearance+".png"),fullPage:true,animations:"disabled"});
    }
   }
   await family.selectOption("verdant");
   await mode.selectOption("auto");
   for(const appearance of ["light","dark"]){
    await page.emulateMedia({colorScheme:appearance});
    await page.waitForFunction(value=>getComputedStyle(document.documentElement).getPropertyValue("--gc-canvas").trim()===value,ATLAS.verdant[appearance].canvas);
   }
   await page.emulateMedia({colorScheme});
   const active=await readTokens();for(const k of invariant)assert.equal(active[k],baseline[k],"Atlas changed "+k);
   await page.evaluate(()=>{document.documentElement.dataset.gcContrast="more";document.documentElement.dataset.gcTransparency="reduce";});
   const fallback=await readTokens();assert.equal(fallback["lens-fill"],fallback["lens-solid"]);assert.equal(fallback["outline-soft"],fallback.outline);
   await page.evaluate(()=>{delete document.documentElement.dataset.gcContrast;delete document.documentElement.dataset.gcTransparency;});
   // Independently configured nested apps reset inherited family; opt-in stays local.
   const scope=await page.evaluate(()=>{const app=document.createElement("div");app.className="gc-app";app.dataset.gcTheme="light";app.dataset.gcAccent="ember";document.body.append(app);
    const read=()=>getComputedStyle(app).getPropertyValue("--gc-canvas").trim();
    const reset=read();app.dataset.gcPalette="porcelain";const local=read(),brand=getComputedStyle(app).getPropertyValue("--gc-brand").trim();app.remove();return {reset,local,brand};});
   assert.deepEqual(scope,{reset:"#F7F7F7",local:ATLAS.porcelain.light.canvas,brand:"#A43F1D"});
   await family.selectOption("default");assert.deepEqual(await readTokens(),baseline);
   await themeSummary.focus();await page.keyboard.press("Enter");assert.equal(await theme.getAttribute("open"),null);
   await unchanged();assert.ok(await noOverflow());console.log("PASS",engine,name,"Theme Atlas eighteen variants, system appearance, local scope, independent colors, reset and selection");
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-queue.png"),fullPage:true});
   await mark.click();await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="2 of 5 reviewed");
   assert.equal(await mark.getAttribute("aria-disabled"),"true");
   assert.equal(await reopen.getAttribute("aria-disabled"),"false");
   // The native menu dismisses on scroll. Wait for actual trigger geometry
   // and viewport scroll to settle after theme disclosure reflow.
   await page.locator("#more-actions").scrollIntoViewIfNeeded();
   await page.evaluate(()=>new Promise((resolve,reject)=>{
    let previous="",since=performance.now(),start=since;
    function frame(now){
     const r=document.querySelector("#more-actions").getBoundingClientRect();
     const signature=[scrollX,scrollY,r.x,r.y,r.width,r.height,document.documentElement.scrollHeight].join("|");
     if(signature!==previous){previous=signature;since=now;}
     if(now-since>=250)resolve();
     else if(now-start>5000)reject(Error("Review toolbar geometry did not settle"));
     else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   }));
   await page.locator("#more-actions").click();
   await menu.waitFor({state:"visible"});
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-menu.png"),fullPage:true});
   await menu.getByRole("menuitem",{name:"Return to review"}).click();
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="0 of 5 reviewed");
   await menu.waitFor({state:"hidden"});
   assert.equal(await page.evaluate(()=>document.activeElement.id),"more-actions");
   await page.keyboard.press("Control+k");
   await dialog.waitFor({state:"visible"});
   assert.equal(await page.evaluate(()=>document.activeElement.id),"action-search");
   await page.locator("#action-search").fill("sync");
   const planned=dialog.getByRole("button",{name:"Sync review state Planned"});
   assert.equal(await planned.getAttribute("aria-disabled"),"true");
   await page.locator("#action-search").fill("approve");
   assert.ok(await dialog.getByRole("button",{name:"Mark reviewed Ready"}).isVisible());
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-palette.png"),fullPage:true});
   await page.keyboard.press("Enter");
   await dialog.waitFor({state:"hidden"});
   assert.equal(await page.locator("#review-count").textContent(),"2 of 5 reviewed");
   // Hold only the test transport, never the shipped refresh.
   const holdRefresh=async route=>{await new Promise(resolve=>setTimeout(resolve,2500));await route.continue().catch(()=>{});};
   await page.route("**/review-queue.json",holdRefresh);
   await update();
   await page.locator("#cancel-refresh").waitFor({state:"visible"});
   assert.equal(await refreshState(),"true");
   await page.locator("#open-actions").click();
   assert.equal(await dialog.locator('[data-gc-command="review.refresh"]').getAttribute("aria-disabled"),"true");
   await page.keyboard.press("Escape");
   await dialog.waitFor({state:"hidden"});
   // Fast cancellation: modal Escape is not cancellation of an independent update.
   if(await page.locator("#cancel-refresh").isVisible())await page.locator("#cancel-refresh").click();
   await page.waitForFunction(()=>document.querySelector("#cancel-refresh").hidden);
   assert.match(await page.locator("#action-status").textContent(),/Refresh cancelled|Local queue refreshed/);
   assert.equal(await page.locator("#review-count").textContent(),"2 of 5 reviewed");
   await page.locator("#open-actions").click();await page.locator("#action-search").fill("refresh");await page.keyboard.press("Enter");
   assert.equal(await dialog.getAttribute("aria-busy"),"true");
   await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
   await page.waitForFunction(()=>document.querySelector("#action-status").textContent.includes("cancelled"));
   assert.equal(await page.locator("#review-count").textContent(),"2 of 5 reviewed");
   await page.locator("#row-palette").check();
   await page.locator("#row-palette").focus();
   await page.keyboard.press("Control+Shift+Enter");
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="3 of 5 reviewed");
   await page.locator("#row-native").check();
   await page.locator("#open-actions").click();
   await page.locator("#action-search").fill("approve");
   await page.keyboard.press("Control+Shift+Enter");
   assert.equal(await page.locator("#review-count").textContent(),"3 of 5 reviewed");
   await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
   await page.locator("#row-native").focus();
   await page.keyboard.press("Meta+Shift+Enter");
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="4 of 5 reviewed");
   const undo=page.locator('.aw-tools [data-aw-action="review.undo"]'),redo=page.locator('.aw-tools [data-aw-action="review.redo"]');
   assert.equal(await undo.getAttribute("aria-disabled"),"false");
   assert.equal(await redo.getAttribute("aria-disabled"),"true");
   // Undo follows the committed operation, never the current selection.
   await page.locator("#row-native").uncheck();
   await undo.click();
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="3 of 5 reviewed");
   assert.equal(await redo.getAttribute("aria-disabled"),"false");
   assert.equal(await trailPrevious.textContent(),"Last change: Mark reviewed");
   assert.equal(await trailNext.textContent(),"Can be redone: Mark reviewed");
   assert.ok(await trailNext.isVisible());
   if(trailShots){await trailNext.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(trailShots,engine+"-"+name+"-review-both.png"),fullPage:true,animations:"disabled"});}
   await page.locator("#row-native").focus();await page.keyboard.press("Control+Shift+z");
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="4 of 5 reviewed");
   await page.locator("#row-native").focus();await page.keyboard.press("Control+z");
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="3 of 5 reviewed");
   await page.locator("#open-actions").click();await page.locator("#action-search").fill("redo");
   assert.ok(await dialog.getByRole("button",{name:"Redo last change Ready"}).isVisible());
   await page.keyboard.press("Enter");await dialog.waitFor({state:"hidden"});
   assert.equal(await page.locator("#review-count").textContent(),"4 of 5 reviewed");
   await page.locator("#more-actions").scrollIntoViewIfNeeded();
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.locator("#more-actions").click();await menu.waitFor({state:"visible"});
   await menu.getByRole("menuitem",{name:"Undo last change"}).click();
   await menu.waitFor({state:"hidden"});assert.equal(await page.locator("#review-count").textContent(),"3 of 5 reviewed");
   await page.locator("#row-privacy").check();await mark.click();
   await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="4 of 5 reviewed");
   assert.equal(await redo.getAttribute("aria-disabled"),"true");
   assert.equal(await trailNext.textContent(),"");assert.equal(await trailNext.isVisible(),false);
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-history.png"),fullPage:true});
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"review toolbar/menu/palette, selection, availability, cancellation, geometry");
   await page.unroute("**/review-queue.json",holdRefresh);
   const pulseRegion=page.locator("#pulse-region"),pulseStatus=page.locator("#pulse-status"),pulseCount=page.locator("#pulse-count");
   await page.route("**/review-queue.json",route=>route.fulfill({status:503,body:"Unavailable"}));
   const countBefore=await page.locator("#review-count").textContent();
   await update();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh failed"));
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-failed.png"),fullPage:true,animations:"disabled"});}
   await page.unroute("**/review-queue.json");
   await page.route("**/review-queue.json",route=>route.fulfill({status:200,contentType:"application/json",body:'[{"id":"wrong"}]'}));
   await update();await page.waitForFunction(()=>document.querySelector("#pulse-count").textContent==="1 of 2 checks"&&document.querySelector("#pulse-status").textContent.startsWith("Refresh failed"));
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   await page.unroute("**/review-queue.json");
   await page.route("**/review-queue.json",holdRefresh);
   await update();await page.locator("#cancel-refresh").waitFor({state:"visible"});
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await pulseRegion.locator("progress").getAttribute("value"),"0");
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-working.png"),fullPage:true,animations:"disabled"});}
   await page.locator("#cancel-refresh").click();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh cancelled"));
   assert.equal(await page.locator("#cancel-refresh").isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"open-actions");
   await page.unroute("**/review-queue.json",holdRefresh);
   await update();await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Local queue refreshed"));
   assert.equal(await pulseCount.textContent(),"2 of 2 checks");
   assert.equal(await pulseRegion.locator("progress").getAttribute("value"),"2");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-complete.png"),fullPage:true,animations:"disabled"});}
   // The real five-second deadline must stop a held local read without a false success.
   let heldRoute;
   await page.route("**/review-queue.json",route=>{heldRoute=route;});
   await update();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh timed out"),null,{timeout:12000});
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.equal(await refreshState(),"false");
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-timed-out.png"),fullPage:true,animations:"disabled"});}
   if(heldRoute)await heldRoute.abort().catch(()=>{});
   await page.unroute("**/review-queue.json");
   await update();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Local queue refreshed"));
   assert.equal(await pulseCount.textContent(),"2 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Pulse actual read, failure, invalid data, cancellation, timeout, retry and confirmed completion");
   // Theme Continuum uses a fresh Review visit, not a reconstruction of the live workflow.
   const visitTheme=async()=>{
    assert.equal((await page.goto(base+"/lab/action-workspace.html")).status(),200);
    await page.locator("#row-navigation").waitFor();
    await page.setViewportSize({width,height});
    if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
    assert.equal(await theme.getAttribute("open"),null);
    await themeSummary.focus();await page.keyboard.press("Enter");
    assert.equal(await theme.getAttribute("open"),"");
    assert.ok(await noOverflow());
   };
   const savedStatus=page.locator("#atlas-status");
   const stored=()=>page.evaluate(key=>localStorage.getItem(key),themeKey);
   const captureTheme=async suffix=>{if(themeContinuumShots)await page.screenshot({path:resolve(themeContinuumShots,engine+"-"+name+"-"+suffix+".png"),fullPage:true,animations:"disabled"});};
   await visitTheme();
   assert.equal(await stored(),null);
   await page.evaluate(()=>localStorage.setItem("gc-ui.lab.theme-test-sentinel","keep"));
   await page.locator("#row-navigation").check();
   await family.selectOption("rosewood");await mode.selectOption("dark");
   assert.equal(await stored(),null);
   assert.equal(await savedStatus.textContent(),"Preview only. No saved theme.");
   await page.locator("#atlas-save").focus();await page.keyboard.press("Enter");
   assert.deepEqual(JSON.parse(await stored()),{version:1,family:"rosewood",mode:"dark"});
   assert.equal(await savedStatus.textContent(),"Saved on this browser: Rosewood · Dark.");
   assert.equal(await page.locator("#row-navigation").isChecked(),true);
   await captureTheme("saved");
   await family.selectOption("glacier");await mode.selectOption("light");
   assert.equal(await savedStatus.textContent(),"Preview only. Saved: Rosewood · Dark.");
   await page.locator("#atlas-reset").click();
   assert.equal(await family.inputValue(),"default");assert.equal(await mode.inputValue(),"auto");
   assert.equal(JSON.parse(await stored()).family,"rosewood");
   assert.equal(await page.locator("#row-navigation").isChecked(),true);
   await visitTheme();
   assert.equal(await family.inputValue(),"rosewood");assert.equal(await mode.inputValue(),"dark");
   assert.equal(await savedStatus.textContent(),"Saved on this browser: Rosewood · Dark.");
   assert.equal(await page.locator("#row-navigation").isChecked(),false);
   assert.equal(await page.locator("#review-count").textContent(),"0 of 5 reviewed");
   assert.equal((await readTokens()).canvas,ATLAS.rosewood.dark.canvas);
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.gcAccent),"lagoon");
   await captureTheme("restored");
   await page.locator("#atlas-forget").click();
   assert.equal(await stored(),null);assert.equal(await family.inputValue(),"rosewood");
   assert.equal(await savedStatus.textContent(),"Saved theme forgotten. Preview unchanged.");
   assert.equal(await page.evaluate(()=>localStorage.getItem("gc-ui.lab.theme-test-sentinel")),"keep");
   await visitTheme();
   assert.equal(await family.inputValue(),"default");assert.equal(await mode.inputValue(),"auto");
   const corrupt='{"version":2,"family":"tidal","mode":"dark"}';
   await page.evaluate(({key,corrupt})=>localStorage.setItem(key,corrupt),{key:themeKey,corrupt});
   await visitTheme();
   assert.equal(await family.inputValue(),"default");assert.equal(await stored(),corrupt);
   assert.equal(await savedStatus.textContent(),"Saved theme invalid. App default restored; no data changed.");
   await captureTheme("invalid");
   await page.locator("#atlas-forget").click();assert.equal(await stored(),null);
   await page.evaluate(()=>localStorage.removeItem("gc-ui.lab.theme-test-sentinel"));
   await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Denied","SecurityError");}}));
   await visitTheme();
   assert.equal(await savedStatus.textContent(),"Local storage unavailable. App default restored.");
   await family.selectOption("aurora");await mode.selectOption("light");
   await page.locator("#atlas-save").click();
   assert.equal(await savedStatus.textContent(),"Save could not be verified. Preview unchanged.");
   assert.equal(await family.inputValue(),"aurora");
   await captureTheme("denied");
   await page.locator("#atlas-forget").click();
   assert.equal(await savedStatus.textContent(),"Removal could not be verified. Preview unchanged.");
   await page.locator("#atlas-reset").click();
   assert.equal(await family.inputValue(),"default");assert.equal(await mode.inputValue(),"auto");
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Theme Continuum explicit save, reset, reload, forget, invalid and denied storage");


  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
