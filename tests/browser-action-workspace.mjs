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
const flowShots=process.env.GC_FLOW_SCREENSHOTS;
if(flowShots)await mkdir(flowShots,{recursive:true});
const splitShots=process.env.GC_SPLIT_SCREENSHOTS;
if(splitShots)await mkdir(splitShots,{recursive:true});
const continuumShots=process.env.GC_CONTINUUM_SCREENSHOTS;
if(continuumShots)await mkdir(continuumShots,{recursive:true});
const pulseShots=process.env.GC_PULSE_SCREENSHOTS;
if(pulseShots)await mkdir(pulseShots,{recursive:true});
const inspectorShots=process.env.GC_INSPECTOR_SCREENSHOTS;
if(inspectorShots)await mkdir(inspectorShots,{recursive:true});
const trailShots=process.env.GC_TRAIL_SCREENSHOTS;
if(trailShots)await mkdir(trailShots,{recursive:true});
const atlasShots=process.env.GC_ATLAS_SCREENSHOTS;
if(atlasShots)await mkdir(atlasShots,{recursive:true});
const themeContinuumShots=process.env.GC_THEME_CONTINUUM_SCREENSHOTS;
if(themeContinuumShots)await mkdir(themeContinuumShots,{recursive:true});
const harmonyShots=process.env.GC_HARMONY_SCREENSHOTS;
if(harmonyShots)await mkdir(harmonyShots,{recursive:true});
// Dynamic root text scaling may propagate across multiple WebKit layouts.
async function waitStableFilesLayout(page){
 await page.waitForFunction(()=>[".cf-toolbar",".cf-title-row",".cf-browse",".cf-detail",".cf-actions","#document-preview"].every(sel=>getComputedStyle(document.querySelector(sel)).fontSize===getComputedStyle(document.documentElement).fontSize));
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const start=performance.now();let last=null,since=start;
  function frame(now){
   const selectors=["#document-preview",'[data-file-id="recipes"]'];
   const signature=selectors.flatMap(sel=>{
    const r=document.querySelector(sel).getBoundingClientRect();
    return [r.left+scrollX,r.top+scrollY,r.width,r.height];
   }).concat(document.documentElement.scrollHeight).join("|");
   if(signature!==last){last=signature;since=now;}
   if(now-since>=250)resolve();
   else if(now-start>5000)reject(Error("Files geometry did not stabilize"));
   else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }));
}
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
   assert.equal(await trailPrevious.textContent(),"No previous change");
   assert.equal(await trailNext.isVisible(),false);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(await noOverflow(),name+" document overflow");
   const mark=page.locator('.aw-tools [data-aw-action="review.mark"]'),reopen=page.locator('.aw-tools [data-aw-action="review.reopen"]'),refresh=page.locator('.aw-tools [data-aw-action="review.refresh"]');
   const dialog=page.locator("#action-dialog"), menu=page.locator("#action-menu");
   assert.equal(await mark.getAttribute("aria-disabled"),"true");
   await page.locator("#row-navigation").check();
   await page.locator("#row-motion").check();
   assert.equal(await mark.getAttribute("aria-disabled"),"false");
   // Theme changes must not reconstruct the workflow or lose its selection.
   const theme=page.locator(".aw-theme"),family=page.locator("#atlas-family"),mode=page.locator("#atlas-mode");
   const themeSummary=theme.locator("summary");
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
   await refresh.click();
   await page.locator("#cancel-refresh").waitFor({state:"visible"});
   assert.equal(await refresh.getAttribute("aria-disabled"),"true");
   await page.locator("#open-actions").click();
   assert.equal(await dialog.locator('[data-gc-command="review.refresh"]').getAttribute("aria-disabled"),"true");
   await page.keyboard.press("Escape");
   await dialog.waitFor({state:"hidden"});
   // Fast cancellation: modal Escape is not cancellation of an independent toolbar operation.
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
   assert.equal(await trailNext.textContent(),"Next redo: Mark reviewed");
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
   await refresh.click();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh failed"));
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-failed.png"),fullPage:true,animations:"disabled"});}
   await page.unroute("**/review-queue.json");
   await page.route("**/review-queue.json",route=>route.fulfill({status:200,contentType:"application/json",body:'[{"id":"wrong"}]'}));
   await refresh.click();await page.waitForFunction(()=>document.querySelector("#pulse-count").textContent==="1 of 2 checks"&&document.querySelector("#pulse-status").textContent.startsWith("Refresh failed"));
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   await page.unroute("**/review-queue.json");
   await page.route("**/review-queue.json",holdRefresh);
   await refresh.click();await page.locator("#cancel-refresh").waitFor({state:"visible"});
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await pulseRegion.locator("progress").getAttribute("value"),"0");
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-working.png"),fullPage:true,animations:"disabled"});}
   await page.locator("#cancel-refresh").click();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh cancelled"));
   assert.equal(await page.locator("#cancel-refresh").isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"open-actions");
   await page.unroute("**/review-queue.json",holdRefresh);
   await refresh.click();await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Local queue refreshed"));
   assert.equal(await pulseCount.textContent(),"2 of 2 checks");
   assert.equal(await pulseRegion.locator("progress").getAttribute("value"),"2");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-complete.png"),fullPage:true,animations:"disabled"});}
   // The real five-second deadline must stop a held local read without a false success.
   let heldRoute;
   await page.route("**/review-queue.json",route=>{heldRoute=route;});
   await refresh.click();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Refresh timed out"),null,{timeout:12000});
   assert.equal(await pulseCount.textContent(),"0 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.equal(await refresh.getAttribute("aria-disabled"),"false");
   if(pulseShots){await pulseRegion.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(pulseShots,engine+"-"+name+"-timed-out.png"),fullPage:true,animations:"disabled"});}
   if(heldRoute)await heldRoute.abort().catch(()=>{});
   await page.unroute("**/review-queue.json");
   await refresh.click();
   await page.waitForFunction(()=>document.querySelector("#pulse-status").textContent.startsWith("Local queue refreshed"));
   assert.equal(await pulseCount.textContent(),"2 of 2 checks");
   assert.equal(await page.locator("#review-count").textContent(),countBefore);
   assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Pulse actual read, failure, invalid data, cancellation, timeout, retry and confirmed completion");
   // A separate existing workspace consumes the same source-only infrastructure.
   assert.equal((await page.goto(base+"/lab/content-first.html")).status(),200);
   await page.locator("#file-favorite").waitFor();
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const favorite=page.locator("#file-favorite"),fileUndo=page.locator("#file-undo"),fileRedo=page.locator("#file-redo");
   const fileDialog=page.locator("#file-command-dialog"),only=page.locator("#favorites-only");
   const fileTrailPrevious=page.locator("#file-trail-previous"),fileTrailNext=page.locator("#file-trail-next");
   assert.equal(await fileTrailPrevious.textContent(),"No previous change");
   assert.equal(await fileTrailNext.isVisible(),false);
   assert.equal(await page.locator("#selected-file").textContent(),"Travel notes.md");
   assert.equal(await favorite.getAttribute("aria-pressed"),"false");
   assert.equal(await fileUndo.getAttribute("aria-disabled"),"true");
   await favorite.click();assert.equal(await favorite.getAttribute("aria-pressed"),"true");
   assert.equal(await fileTrailPrevious.textContent(),"Last change: Add favorite");
   await page.locator('[data-file-id="recipes"]').click();
   assert.equal(await favorite.getAttribute("aria-pressed"),"false");
   await page.locator("#file-commands").click();
   await page.locator("#file-command-search").fill("toggle");
   assert.ok(await fileDialog.getByRole("button",{name:"Toggle favorite Ready"}).isVisible());
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-files-palette.png"),fullPage:true});
   await page.keyboard.press("Enter");await fileDialog.waitFor({state:"hidden"});
   assert.equal(await favorite.getAttribute("aria-pressed"),"true");
   await only.check();
   assert.equal(await page.locator("#result-count").textContent(),"2 sample files");
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-files-favorites.png"),fullPage:true});
   await page.locator('[data-file-id="travel"]').click();
   await fileUndo.click();
   assert.equal(await page.locator("#result-count").textContent(),"1 sample file");
   assert.equal(await page.locator("#selected-file").textContent(),"Travel notes.md");
   await only.focus();await page.keyboard.press("Control+Shift+z");
   await page.waitForFunction(()=>document.querySelector("#result-count").textContent==="2 sample files");
   await page.locator('[data-file-id="recipes"]').click();
   await favorite.click();assert.equal(await page.locator("#selected-file").textContent(),"Select a sample file");
   assert.equal(await favorite.getAttribute("aria-disabled"),"true");
   await page.locator("#filter").fill("travel");
   await page.keyboard.press("Control+z");
   assert.equal(await fileRedo.getAttribute("aria-disabled"),"true");
   await page.locator("#filter").fill("");
   await fileUndo.click();
   assert.equal(await page.locator("#result-count").textContent(),"2 sample files");
   assert.equal(await page.locator("#selected-file").textContent(),"Select a sample file");
   await only.uncheck();assert.equal(await page.locator("#result-count").textContent(),"4 sample files");
   assert.ok(await noOverflow(),name+" file workspace overflow");assert.deepEqual(errors,[]);
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-files-restored.png"),fullPage:true});
   console.log("PASS",engine,name,"file favorites, filter, palette, history, focus and geometry");
   // Fresh session for contextual Action Lens discovery and shared dispatch.
   await page.reload();
   await page.locator('[data-lens-action="files.favorite"]').waitFor({state:"visible"});
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const lensFavorite=page.locator('[data-lens-action="files.favorite"]'),lensUndo=page.locator('[data-lens-action="files.undo"]'),lensRedo=page.locator('[data-lens-action="files.redo"]');
   assert.ok(await lensFavorite.isVisible());assert.ok(!(await lensUndo.isVisible()));assert.ok(!(await lensRedo.isVisible()));
   assert.equal(await lensFavorite.textContent(),"Add to favorites");
   await lensFavorite.scrollIntoViewIfNeeded();
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-lens-selected.png"),fullPage:true,animations:"disabled"});
   await lensFavorite.click();assert.equal(await favorite.getAttribute("aria-pressed"),"true");assert.ok(await lensUndo.isVisible());assert.equal(await lensFavorite.textContent(),"Remove from favorites");
   await page.locator('[data-file-id="recipes"]').click();
   await lensUndo.click();assert.equal(await favorite.getAttribute("aria-pressed"),"false");assert.ok(await lensRedo.isVisible());
   assert.equal(await fileTrailPrevious.textContent(),"No previous change");
   assert.equal(await fileTrailNext.textContent(),"Next redo: Add favorite");
   assert.ok(await fileTrailNext.isVisible());
   if(trailShots){await fileTrailNext.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(trailShots,engine+"-"+name+"-files-redo.png"),fullPage:true,animations:"disabled"});}
   await lensRedo.click();await only.check();
   assert.equal(await fileTrailPrevious.textContent(),"Last change: Add favorite");
   assert.equal(await fileTrailNext.textContent(),"");assert.equal(await fileTrailNext.isVisible(),false);
   if(trailShots){await fileTrailPrevious.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(trailShots,engine+"-"+name+"-files-undo.png"),fullPage:true,animations:"disabled"});}
   assert.equal(await page.locator("#result-count").textContent(),"1 sample file");
   assert.equal(await page.locator("#selected-file").textContent(),"Select a sample file");
   assert.ok(!(await lensFavorite.isVisible()));assert.ok(await lensUndo.isVisible());
   await lensUndo.scrollIntoViewIfNeeded();
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-lens-history.png"),fullPage:true,animations:"disabled"});
   await lensUndo.click();assert.equal(await page.locator("#result-count").textContent(),"0 sample files");
   assert.ok(await lensRedo.isVisible());assert.ok(!(await lensUndo.isVisible()));
   assert.equal(await page.evaluate(()=>document.activeElement.id),"file-commands");
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Action Lens context, shared history, focus recovery and geometry");
   // Flow is an enhancement only: state commits immediately in either preference.
   await page.reload();
   await page.locator('[data-lens-action="files.favorite"]').waitFor({state:"visible"});
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const preview=page.locator("#document-preview");
   const flowCount=()=>preview.evaluate(el=>el.getAnimations().filter(a=>a.id==="gc-flow-reveal").length);
   assert.equal(await flowCount(),0,"initial selection must not animate");
   // Wait for text scaling and measured layout before pointer input, not after.
   await waitStableFilesLayout(page);
   const recipeRow=page.locator('[data-file-id="recipes"]');
   await recipeRow.scrollIntoViewIfNeeded();
   await waitStableFilesLayout(page);
   await recipeRow.click();
   assert.equal(await recipeRow.getAttribute("aria-pressed"),"true","pointer selection must commit");
   assert.equal(await page.locator("#preview-title").textContent(),"Recipe index");
   assert.equal(await flowCount(),0,"reduced motion must remain static");
   if(flowShots){await preview.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(flowShots,engine+"-"+name+"-flow-reduced.png"),fullPage:true});}
   await page.emulateMedia({reducedMotion:"no-preference"});
   await page.waitForFunction(()=>!matchMedia("(prefers-reduced-motion: reduce)").matches && getComputedStyle(document.querySelector("#document-preview")).getPropertyValue("--gc-motion-fast").trim()==="120ms");
   // Allow persistent MediaQueryList change delivery and style recalculation.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const interrupted=await page.evaluate(()=>{
    const el=document.querySelector("#document-preview"),pick=id=>document.querySelector('[data-file-id="'+id+'"]').click();
    pick("travel");
    const first=el.getAnimations().find(a=>a.id==="gc-flow-reveal");
    if(!first)return {missing:true};
    first.pause();first.currentTime=30;
    pick("reading");
    const next=el.getAnimations().find(a=>a.id==="gc-flow-reveal");
    if(!next)return {missing:true,old:first.playState};
    next.pause();next.currentTime=60;
    return {old:first.playState,count:el.getAnimations().filter(a=>a.id==="gc-flow-reveal").length,duration:next.effect.getTiming().duration,title:document.querySelector("#preview-title").textContent,opacity:getComputedStyle(el).opacity};
   });
   assert.deepEqual(interrupted,{old:"idle",count:1,duration:120,title:"Reading list",opacity:"1"});
   if(flowShots){await preview.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(flowShots,engine+"-"+name+"-flow-interrupted.png"),fullPage:true});}
   await page.emulateMedia({reducedMotion:"reduce"});
   await page.waitForFunction(()=>document.querySelector("#document-preview").getAnimations().every(a=>a.id!=="gc-flow-reveal"));
   assert.equal(await page.locator("#preview-title").textContent(),"Reading list");
   await page.emulateMedia({reducedMotion:"no-preference"});
   await page.waitForFunction(()=>!matchMedia("(prefers-reduced-motion: reduce)").matches && getComputedStyle(document.querySelector("#document-preview")).getPropertyValue("--gc-motion-fast").trim()==="120ms");
   // Allow persistent MediaQueryList change delivery and style recalculation.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const same=await page.evaluate(()=>{
    const el=document.querySelector("#document-preview");
    document.querySelector('[data-file-id="travel"]').click();
    const a=el.getAnimations().find(a=>a.id==="gc-flow-reveal");if(!a)return {exists:false,transform:getComputedStyle(el).transform,hidden:document.hidden,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches};a.pause();
    document.querySelector('[data-file-id="travel"]').click();
    return {exists:true,same:el.getAnimations().find(a=>a.id==="gc-flow-reveal")===a};
   });
   assert.deepEqual(same,{exists:true,same:true},"same selection does not replay");
   await page.locator("#filter").fill("no match");
   assert.equal(await preview.isVisible(),false);
   assert.equal(await flowCount(),0,"clearing selection cancels effect");
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Flow token motion, reduced preference, interruption, semantic state and cleanup");
   await page.reload();
   await page.locator('[data-lens-action="files.favorite"]').waitFor({state:"visible"});
   await page.locator("#appearance").selectOption(colorScheme);
   await page.emulateMedia({reducedMotion:"reduce"});
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const handle=page.locator("#split-handle"),range=page.locator("#split-range"),reset=page.locator("#split-reset"),workspace=page.locator(".cf-workspace");
   const ratio=()=>handle.getAttribute("aria-valuenow");
   if(name!=="desktop"){
    await handle.waitFor({state:"hidden"});
    assert.ok(!(await range.isVisible()));assert.ok(!(await reset.isVisible()));
    assert.ok(await noOverflow());
    if(splitShots)await page.screenshot({path:resolve(splitShots,engine+"-"+name+"-stacked.png"),fullPage:true,animations:"disabled"});
   }else{
    await handle.waitFor({state:"visible"});
    assert.equal(await ratio(),"40");
    if(splitShots)await page.screenshot({path:resolve(splitShots,engine+"-desktop-default.png"),fullPage:true,animations:"disabled"});
    await handle.focus();await page.keyboard.press("ArrowRight");assert.equal(await ratio(),"45");
    await page.keyboard.press("End");assert.equal(await ratio(),"55");
    await page.keyboard.press("Home");assert.equal(await ratio(),"30");
    await reset.click();assert.equal(await ratio(),"40");
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const box=await handle.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+30);await page.mouse.down();
    await page.mouse.move(box.x+box.width/2+100,box.y+30,{steps:5});await page.mouse.up();
    assert.ok(Number(await ratio())>45,JSON.stringify({box,ratio:await ratio()}));assert.equal(await workspace.getAttribute("data-split-dragging"),null);
    await page.waitForFunction(()=>{const w=document.querySelector(".cf-workspace"),b=document.querySelector("#browse-pane"),h=document.querySelector("#split-handle");return Math.abs(100*b.clientWidth/(w.clientWidth-h.clientWidth)-Number(h.getAttribute("aria-valuenow")))<=1;});
    const geometry=await page.evaluate(()=>{
     const w=document.querySelector(".cf-workspace"),b=document.querySelector("#browse-pane"),h=document.querySelector("#split-handle");
     return {ratio:Math.round(100*b.clientWidth/(w.clientWidth-h.clientWidth)),width:w.clientWidth,browse:b.clientWidth,handle:h.clientWidth,grid:getComputedStyle(w).gridTemplateColumns};
    });
    assert.ok(Math.abs(geometry.ratio-Number(await ratio()))<=1,JSON.stringify({geometry,ratio:await ratio()}));
    if(splitShots)await page.screenshot({path:resolve(splitShots,engine+"-desktop-resized.png"),fullPage:true,animations:"disabled"});
    await range.focus();await page.keyboard.press("Home");assert.equal(await ratio(),"30");
    await page.keyboard.press("End");assert.equal(await ratio(),"55");
    await page.evaluate(()=>document.documentElement.dir="rtl");
    await handle.focus();await page.keyboard.press("ArrowRight");assert.equal(await ratio(),"50");
    await page.keyboard.press("ArrowLeft");assert.equal(await ratio(),"55");
    await page.setViewportSize({width:390,height:844});await handle.waitFor({state:"hidden"});
    assert.equal(await page.evaluate(()=>document.activeElement.id),"filter");
    assert.equal(await page.locator("#selected-file").textContent(),"Travel notes.md");
    await page.setViewportSize({width:1100,height:780});await handle.waitFor({state:"visible"});assert.equal(await ratio(),"55");
    await reset.click();assert.equal(await ratio(),"40");
    assert.ok(await noOverflow());
   }
   assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"adaptive split geometry, resizing, compact layout and focus");
   const key="gc-ui.lab.files.layout.v1",layoutStatus=page.locator("#layout-status");
   const readLayout=()=>page.evaluate(key=>localStorage.getItem(key),key);
   assert.equal(await readLayout(),null);
   const layoutToggle=page.locator("#layout-toggle"),layoutPanel=page.locator("#layout-preferences");
   const openLayout=async()=>{if(!await layoutPanel.isVisible())await layoutToggle.click();};
   assert.equal(await layoutToggle.getAttribute("aria-expanded"),"false");
   await openLayout();
   await page.locator("#layout-save").click();
   assert.equal(await layoutStatus.textContent(),"Layout saved on this browser.");
   assert.deepEqual(JSON.parse(await readLayout()),{version:1,ratio:40});
   if(name==="desktop"){
    await handle.focus();await page.keyboard.press("End");
    assert.equal(await ratio(),"55");
    assert.equal(JSON.parse(await readLayout()).ratio,40,"unsaved edits do not persist");
    await page.locator("#layout-save").click();
   }
   await page.locator('[data-file-id="recipes"]').click();
   await page.locator("#filter").fill("recipe");
   await page.reload();
   await page.waitForFunction(()=>document.querySelector("#layout-status").textContent==="Saved layout restored.");
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   assert.equal(await ratio(),name==="desktop"?"55":"40");
   assert.equal(await page.locator("#filter").inputValue(),"");
   assert.equal(await page.locator("#selected-file").textContent(),"Travel notes.md");
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.waitForFunction(scheme=>getComputedStyle(document.body).color===(scheme==="dark"?"rgb(244, 244, 244)":"rgb(32, 32, 32)"),colorScheme);
   if(continuumShots)await page.screenshot({path:resolve(continuumShots,engine+"-"+name+"-restored.png"),fullPage:true,animations:"disabled"});
   await page.evaluate(()=>localStorage.setItem("unrelated-layout-test","keep"));
   await openLayout();
   await page.locator("#layout-forget").click();
   assert.equal(await readLayout(),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem("unrelated-layout-test")),"keep");
   assert.equal(await ratio(),name==="desktop"?"55":"40","forget does not change live width");
   await page.evaluate(key=>localStorage.setItem(key,'{"version":99,"ratio":54}'),key);
   await page.reload();
   await page.waitForFunction(()=>document.querySelector("#layout-status").textContent==="Saved layout invalid. Using default width.");
   assert.equal(await ratio(),"40");
   assert.equal(await readLayout(),'{"version":99,"ratio":54}');
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.waitForFunction(scheme=>getComputedStyle(document.body).color===(scheme==="dark"?"rgb(244, 244, 244)":"rgb(32, 32, 32)"),colorScheme);
   if(continuumShots)await page.screenshot({path:resolve(continuumShots,engine+"-"+name+"-invalid.png"),fullPage:true,animations:"disabled"});
   await page.evaluate(()=>{Object.defineProperty(window,"localStorage",{get(){throw new Error("denied");},configurable:true});});
   await openLayout();
   await page.locator("#layout-save").click();
   assert.equal(await layoutStatus.textContent(),"Could not save layout. Current layout is unchanged.");
   assert.equal(await ratio(),"40");
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Continuum explicit save, restore, forget, invalid and denied storage");
   await page.reload();
   await page.locator('[data-lens-action="files.favorite"]').waitFor({state:"visible"});
   await page.locator("#appearance").selectOption(colorScheme);
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const inspector=page.locator("#file-inspector"),toggle=page.locator("#inspector-toggle"),closeInspector=page.locator("#inspector-close");
   assert.equal(await toggle.getAttribute("aria-expanded"),"false");assert.equal(await inspector.isVisible(),false);
   const previewPosition=()=>page.locator("#document-preview").evaluate(el=>el.getBoundingClientRect().top+scrollY);
   await waitStableFilesLayout(page);
   const initialPreview=await previewPosition();
   assert.equal(await layoutPanel.isVisible(),false);
   await layoutToggle.focus();await page.keyboard.press("Space");
   assert.equal(await layoutToggle.getAttribute("aria-expanded"),"true");
   assert.ok(await layoutPanel.isVisible());
   assert.ok(await previewPosition()>initialPreview);
   await page.locator("#layout-save").focus();await page.keyboard.press("Escape");
   assert.equal(await layoutPanel.isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"layout-toggle");
   await waitStableFilesLayout(page);
   assert.ok(Math.abs(await previewPosition()-initialPreview)<=2,JSON.stringify({initialPreview,current:await previewPosition()}));

   await toggle.focus();await page.keyboard.press("Space");
   assert.equal(await toggle.getAttribute("aria-expanded"),"true");assert.equal(await inspector.isVisible(),true);
   // Both disclosures stay independent; Escape inside one must not dismiss the other.
   await layoutToggle.click();
   assert.ok(await inspector.isVisible());assert.ok(await layoutPanel.isVisible());
   await page.locator("#layout-save").focus();await page.keyboard.press("Escape");
   assert.ok(await inspector.isVisible());assert.equal(await layoutPanel.isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"layout-toggle");

   await waitStableFilesLayout(page);
   assert.ok(Math.abs(await previewPosition()-initialPreview)<=2,JSON.stringify({initialPreview,current:await previewPosition()}));
   assert.ok(await inspector.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector("#document-preview").getBoundingClientRect().bottom));
   assert.ok((await toggle.boundingBox()).width>=44);
   assert.equal(await page.locator("#inspector-name").textContent(),"Travel notes.md");
   assert.equal(await page.locator("#inspector-lines").textContent(),"3");
   await favorite.click();assert.equal(await page.locator("#inspector-favorite").textContent(),"Yes");
   await fileUndo.click();assert.equal(await page.locator("#inspector-favorite").textContent(),"No");
   await page.locator('[data-file-id="photos"]').click();
   assert.equal(await page.locator("#inspector-name").textContent(),"Family photos");
   assert.equal(await page.locator("#inspector-kind").textContent(),"Folder");
   assert.equal(await page.locator("#inspector-lines").textContent(),"4");
   if(inspectorShots){await inspector.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(inspectorShots,engine+"-"+name+"-selected.png"),fullPage:true,animations:"disabled"});}
   await page.locator("#filter").fill("no matching sample");
   assert.equal(await page.locator("#inspector-properties").isVisible(),false);
   assert.equal(await page.locator("#inspector-empty").isVisible(),true);
   assert.equal(await page.locator("#inspector-name").textContent(),"");
   if(inspectorShots){await inspector.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(inspectorShots,engine+"-"+name+"-empty.png"),fullPage:true,animations:"disabled"});}
   await closeInspector.focus();await page.keyboard.press("Escape");
   assert.equal(await toggle.getAttribute("aria-expanded"),"false");
   assert.equal(await page.evaluate(()=>document.activeElement.id),"inspector-toggle");
   await page.locator("#filter").fill("");
   await page.locator('[data-file-id="recipes"]').click();
   await toggle.click();assert.equal(await page.locator("#inspector-name").textContent(),"Recipe index.md");
   await closeInspector.click();assert.equal(await inspector.isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.id),"inspector-toggle");
   assert.equal(await page.locator("#selected-file").textContent(),"Recipe index.md");
   await toggle.click();
   await page.setViewportSize({width:390,height:844});
   assert.equal(await inspector.isVisible(),true);
   assert.equal(await page.locator("#inspector-name").textContent(),"Recipe index.md");
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Inspector disclosure, metadata updates, cleared selection, focus and responsive layout");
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
   await page.locator("#row-navigation").check();
   const originalUrl=page.url(),newTab=context.waitForEvent("page");
   await page.locator('a[href="./theme-harmony.html"]').click();
   const harmonyPage=await newTab;
   const harmonyTokens=()=>harmonyPage.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(["canvas","text","brand"].map(k=>[k,s.getPropertyValue("--gc-"+k).trim()]));});
   const originalTheme=await readTokens();
   harmonyPage.on("pageerror",e=>errors.push(e.message));
   await harmonyPage.locator("#harmony-status").waitFor();
   await harmonyPage.setViewportSize({width,height});
   if(rtl)await harmonyPage.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const hs=harmonyPage.locator("#harmony-status"),hf=harmonyPage.locator("#harmony-family"),hm=harmonyPage.locator("#harmony-mode");
   const hp=harmonyPage.locator("#harmony-preview"),sample=harmonyPage.locator("#harmony-specimen"),check=harmonyPage.getByRole("button",{name:"Check draft"});
   const captureHarmony=async suffix=>{if(harmonyShots)await harmonyPage.screenshot({path:resolve(harmonyShots,engine+"-"+name+"-"+suffix+".png"),fullPage:true,animations:"disabled"});};
   assert.equal(await hf.locator("option").count(),9);
   const rootBefore=await harmonyTokens();
   for(const [key,palette] of Object.entries(ATLAS)){
    await hf.selectOption(key);
    for(const appearance of ["light","dark"]){
     await hm.selectOption(appearance);
     assert.equal(await hs.textContent(),"Qualified for sampled preview. 120 of 120 checks passed.");
     assert.equal(await hp.isEnabled(),true);
     assert.equal(await sample.isVisible(),false);
    }
   }
   await hf.selectOption("dune");await hm.selectOption("light");
   await harmonyPage.locator("#harmony-opacity").fill("90");
   assert.equal(await hp.isEnabled(),false);await check.click();
   assert.match(await hs.textContent(),/^Draft needs correction/);
   assert.equal(await hp.isEnabled(),false);assert.equal(await sample.isVisible(),false);
   await harmonyPage.locator("#harmony-failures summary").click();
   assert.match(await harmonyPage.locator("#harmony-failure-list").textContent(),/warning \/ Lens over black/);
   await captureHarmony("failed");
   await harmonyPage.locator("#harmony-reset").click();
   assert.equal(await harmonyPage.locator("#harmony-opacity").inputValue(),"94");
   await hp.focus();await harmonyPage.keyboard.press("Enter");
   assert.equal(await sample.isVisible(),true);
   assert.equal(await sample.evaluate(n=>n.style.getPropertyValue("--gc-canvas")),ATLAS.dune.light.canvas);
   assert.deepEqual(await harmonyTokens(),rootBefore);
   await captureHarmony("qualified");
   await harmonyPage.locator("#harmony-text").fill("bad");
   assert.equal(await sample.isVisible(),false);assert.equal(await hp.isEnabled(),false);
   await check.click();assert.match(await hs.textContent(),/^Invalid draft/);
   assert.equal(await harmonyPage.locator("#harmony-text").getAttribute("aria-invalid"),"true");
   await captureHarmony("invalid");
   await harmonyPage.locator("#harmony-reset").click();
   await harmonyPage.locator("#harmony-text").fill(ATLAS.dune.light.canvas);
   await check.click();assert.match(await hs.textContent(),/^Draft needs correction/);
   assert.equal(await hp.isEnabled(),false);
   await harmonyPage.locator("#harmony-reset").click();assert.equal(await hp.isEnabled(),true);
   assert.ok(await harmonyPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   for(const id of ["harmony-canvas","harmony-text","harmony-opacity"])assert.equal(await harmonyPage.locator("#"+id).evaluate(n=>getComputedStyle(n).direction),"ltr");
   assert.equal(await harmonyPage.evaluate(key=>localStorage.getItem(key),themeKey),null);
   await harmonyPage.close();assert.equal(page.url(),originalUrl);
   assert.equal(await page.locator("#row-navigation").isChecked(),true);assert.deepEqual(await readTokens(),originalTheme);
   assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Theme Harmony 18 variants, Lens failure, gated preview, invalid draft, scoped colors");


  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
