// Real browser tests for paired Theme Studio drafts. No remote requests.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {pathToFileURL} from "node:url";
import {createStudioDraft,importStudioTheme} from "../lab/theme-studio.js";
import {vaultKey} from "../lab/theme-vault.js";
import {themeKey} from "../lab/theme-continuum.js";
import {HARMONY_CONTEXT} from "../lab/theme-harmony-context.js";
const root=process.cwd(),modulePath=process.env.GC_PLAYWRIGHT_MODULE;
if(!modulePath?.startsWith("/"))throw Error("Supply absolute Playwright module");
const core=await import(pathToFileURL(modulePath).href),engine=process.env.GC_ACTION_ENGINE||"chromium";
assert.ok(["chromium","firefox","webkit"].includes(engine));
const shots=process.env.GC_STUDIO_SCREENSHOTS;if(shots)await mkdir(shots,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,"http://127.0.0.1").pathname;
 if(req.method!=="GET"||!/^\/(lab|src|assets)\//.test(path))throw Error();
 const file=resolve(root,"."+path);if(!file.startsWith(root+sep))throw Error();
 res.writeHead(200,{"Content-Type":{".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"}[extname(file)]||"application/octet-stream","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"});res.end(await readFile(file));
}catch{res.writeHead(404);res.end();}});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));const url="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await core[engine].launch({headless:true,...(process.env.GC_BROWSER_BIN?{executablePath:process.env.GC_BROWSER_BIN}:{})});console.log(engine,browser.version());
 for(const [name,width,height,scheme,rtl,scale] of [["desktop",1100,780,"light",false,1],["phone",390,844,"dark",false,1],["rtl-large",390,844,"light",true,2]]){
  const c=await browser.newContext({viewport:{width,height},colorScheme:scheme,reducedMotion:"reduce",serviceWorkers:"block"});
  try{
   await c.route("**/*",r=>r.request().url().startsWith(url+"/")?r.continue():r.abort());
   const errors=[],page=await c.newPage();page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await page.goto(url+"/lab/theme-studio.html");
   await page.locator("#studio-status").waitFor();await page.setViewportSize({width,height});
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const $=id=>page.locator("#studio-"+id),ok="Ready to preview, save and export. 240 of 240 checks passed.";
   const rootTokens=()=>page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ["canvas","text","brand"].map(k=>s.getPropertyValue("--gc-"+k).trim());});
   const before=await rootTokens();
   const capture=async suffix=>{if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-"+suffix+".png"),fullPage:true,animations:"disabled"});};
   const check=page.getByRole("button",{name:"Check both variants"});
   assert.equal(await $("status").textContent(),ok);
   assert.equal(await $("base").locator("option").count(),9);
   await $("base").selectOption("dune");await $("load").click();
   await $("name").fill("Desert Studio");await $("opacity").fill("90");
   assert.equal(await $("preview").isEnabled(),false);assert.equal(await $("export").isEnabled(),false);
   await $("mode").selectOption("dark");assert.equal(await $("opacity").inputValue(),"90");
   await check.click();assert.match(await $("status").textContent(),/^Light and dark must both pass/);
   assert.equal(await $("export").isEnabled(),false);
   await $("failures").locator("summary").click();assert.match(await $("failure-list").textContent(),/light \/ warning \/ Lens over black/);
   await capture("rejected");
   await $("mode").selectOption("light");assert.equal(await $("opacity").inputValue(),"90");
   await $("opacity").fill("94");await $("canvas").fill("#F5E9D7");await check.click();assert.equal(await $("status").textContent(),ok);
   await $("preview").focus();await page.keyboard.press("Enter");assert.equal(await $("specimen").isVisible(),true);
   assert.equal(await $("specimen").evaluate(e=>e.style.getPropertyValue("--gc-canvas")),"#F5E9D7");
   assert.deepEqual(await rootTokens(),before);await capture("light");
   await $("mode").selectOption("dark");assert.equal(await $("specimen").isVisible(),false);
   await $("preview").click();assert.equal(await $("specimen").evaluate(e=>e.style.getPropertyValue("--gc-canvas")),createStudioDraft("dune").dark.canvas);
   await capture("dark");
   await $("export").click();const exported=await $("json").inputValue(),r=importStudioTheme(exported);
   assert.ok(r.passed);assert.equal(r.theme.name,"Desert Studio");assert.equal(r.theme.light.canvas,"#F5E9D7");
   await $("json").fill('{"version":2}');await $("import").click();
   assert.match(await $("transfer-status").textContent(),/^Import rejected/);assert.equal(await $("name").inputValue(),"Desert Studio");assert.equal(await $("export").isEnabled(),true);
   const bad=JSON.parse(exported);bad.dark.text=bad.dark.canvas;await $("json").fill(JSON.stringify(bad));await $("import").click();assert.match(await $("transfer-status").textContent(),/^Import rejected/);
   await $("json").fill(" ".repeat(4097));await $("import").click();assert.match(await $("transfer-status").textContent(),/4096-character/);
   await $("base").selectOption("tidal");await $("load").click();assert.equal(await $("name").inputValue(),"Tidal custom");
   await $("json").fill(exported);await $("import").click();assert.equal(await $("name").inputValue(),"Desert Studio");assert.equal(await $("status").textContent(),ok);
   await $("mode").selectOption("light");assert.equal(await $("canvas").inputValue(),"#F5E9D7");
   // The picker and the code stay in step, and either one needs a new check.
   assert.equal(await $("canvas-picker").inputValue(),"#f5e9d7");
   await $("canvas-picker").evaluate(n=>{n.value="#f3e8d6";n.dispatchEvent(new Event("input",{bubbles:true}));});
   assert.equal(await $("canvas").inputValue(),"#F3E8D6");assert.equal(await $("export").isEnabled(),false);
   assert.ok(await page.locator("#studio-fields input[type=text]").evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).fontWeight==="400"&&n.scrollWidth<=n.clientWidth+1)),"color codes must be readable in full");
   await $("text").fill("invalid");await check.click();assert.equal(await $("export").isEnabled(),false);assert.equal(await $("preview").isEnabled(),false);assert.equal(await $("specimen").isVisible(),false);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.ok(await page.locator("#studio-fields input").evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).direction==="ltr"&&n.getBoundingClientRect().height>=44)));
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   assert.equal(await page.locator("#vault-save").isEnabled(),false);
   await $("base").selectOption("dune");await $("load").click();await $("name").fill("Vault Desert");await check.click();
   const save=page.locator("#vault-save"),load=page.locator("#vault-load"),remove=page.locator("#vault-remove"),selection=page.locator("#vault-selection"),vs=page.locator("#vault-status");
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   await page.evaluate(()=>localStorage.setItem("unrelated-test","keep"));
   await save.focus();await page.keyboard.press("Enter");
   assert.match(await vs.textContent(),/Saved. 1 of 12/);assert.equal(await selection.inputValue(),"Vault Desert");
   await save.click();assert.match(await vs.textContent(),/Name already exists/);
   await $("name").fill("Vault Desert 2");await check.click();await save.click();assert.match(await vs.textContent(),/2 of 12/);
   await capture("vault-saved");
   if(shots)await page.locator('section[aria-labelledby="vault-title"]').screenshot({path:resolve(shots,engine+"-"+name+"-vault-detail.png"),animations:"disabled"});
   await page.reload();await $("status").waitFor();
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   assert.equal(await $("name").inputValue(),"Porcelain custom");assert.match(await vs.textContent(),/2 of 12/);
   await selection.selectOption("Vault Desert");await load.click();assert.equal(await $("name").inputValue(),"Vault Desert");
   await remove.click();assert.equal(await $("name").inputValue(),"Vault Desert");assert.match(await vs.textContent(),/1 of 12/);
   // Simulate another tab changing the collection after selection.
   await selection.selectOption("Vault Desert 2");
   await page.evaluate(key=>localStorage.removeItem(key),vaultKey);
   await remove.click();assert.match(await vs.textContent(),/Collection changed/);
   await save.click();assert.match(await vs.textContent(),/1 of 12/);
   await selection.selectOption("Vault Desert");await remove.click();
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),vaultKey),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem("unrelated-test")),"keep");
   // Use the actual Review workspace with a qualified Vault record and a prior curated choice.
   await save.click();assert.match(await vs.textContent(),/1 of 12/);
   const review=await c.newPage();review.on("pageerror",e=>errors.push(e.message));
   await review.goto(url+"/lab/action-workspace.html");
   if(rtl)await review.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const q=id=>review.locator("#"+id);
   await review.locator(".aw-theme > summary").click();
   await q("atlas-family").selectOption("tidal");await q("atlas-mode").selectOption("dark");await q("atlas-save").click();
   await q("row-navigation").check();
   const read=()=>review.evaluate(()=>{const st=getComputedStyle(document.documentElement);return Object.fromEntries(["canvas","surface","surface-tonal","text","text-soft","outline","outline-soft","lens-solid","lens-fill","focus-ring","brand","positive","warning","negative","wcn-crimson"].map(k=>[k,st.getPropertyValue("--gc-"+k).trim()]));});
   const initialStyle=await review.evaluate(()=>document.documentElement.style.cssText);
   const curated=await read(),savedRaw=await review.evaluate(key=>localStorage.getItem(key),themeKey),vaultRaw=await review.evaluate(key=>localStorage.getItem(key),vaultKey);
   await review.locator(".aw-custom > summary").click();
   await q("custom-family").selectOption("Vault Desert");
   const captureReview=async suffix=>{
    if(suffix!=="forced"){
     const expected=await read();
     await review.waitForFunction(expected=>{
      const rgb=hex=>"rgb("+hex.slice(1).match(/../g).map(v=>parseInt(v,16)).join(", ")+")";
      return getComputedStyle(document.body).backgroundColor===rgb(expected.canvas)&&
       getComputedStyle(document.querySelector(".aw-heading h1")).color===rgb(expected.text)&&
       getComputedStyle(document.querySelector(".aw-heading .gc-support")).color===rgb(expected["text-soft"])&&
       getComputedStyle(document.querySelector(".aw-theme > summary")).color===rgb(expected.text);
     },expected);
    }else assert.equal(await review.evaluate(()=>matchMedia("(forced-colors: active)").matches),true);
    await review.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    if(shots)await review.screenshot({path:resolve(shots,engine+"-"+name+"-custom-"+suffix+".png"),fullPage:true,animations:"disabled"});
   };
   await q("custom-mode").selectOption("light");
   await q("custom-apply").focus();await review.keyboard.press("Enter");
   assert.match(await q("custom-status").textContent(),/Applied Vault Desert/);
   const dune=createStudioDraft("dune");
   assert.equal((await read()).canvas,dune.light.canvas);
   assert.equal((await read()).brand,HARMONY_CONTEXT.accents.lagoon.light.brand);
   assert.equal(await q("atlas-save").isEnabled(),false);assert.equal(await q("row-navigation").isChecked(),true);
   await captureReview("light");
   await q("custom-mode").selectOption("dark");await q("custom-apply").click();
   assert.equal((await read()).canvas,dune.dark.canvas);
   for(const k of ["brand","positive","warning","negative","wcn-crimson"])assert.equal((await read())[k],curated[k]);
   await captureReview("dark");
   await review.locator(".aw-theme > summary").click();await captureReview("workspace");await review.locator(".aw-theme > summary").click();
   await q("custom-mode").selectOption("auto");await q("custom-apply").click();
   for(const colorScheme of ["light","dark"]){
    await review.emulateMedia({colorScheme});
    await review.waitForFunction(expected=>getComputedStyle(document.documentElement).getPropertyValue("--gc-canvas").trim()===expected,dune[colorScheme].canvas);
   }
   await review.evaluate(()=>{document.documentElement.dataset.gcContrast="more";document.documentElement.dataset.gcTransparency="reduce";});
   const fallback=await read();assert.equal(fallback["lens-fill"],fallback["lens-solid"]);assert.equal(fallback["outline-soft"],fallback.outline);
   await review.evaluate(()=>{delete document.documentElement.dataset.gcContrast;delete document.documentElement.dataset.gcTransparency;});
   if(engine==="chromium"){await review.emulateMedia({contrast:"more"});const high=await read();assert.equal(high["lens-fill"],high["lens-solid"]);assert.equal(high["outline-soft"],high.outline);await review.emulateMedia({contrast:"no-preference"});await review.emulateMedia({forcedColors:"active"});const forced=await read();assert.equal(forced["lens-fill"],forced["lens-solid"]);await captureReview("forced");await review.emulateMedia({forcedColors:"none"});}
   await q("custom-return").click();assert.deepEqual(await read(),curated);assert.equal(await q("atlas-save").isEnabled(),true);
   assert.equal(await review.evaluate(()=>document.documentElement.style.cssText),initialStyle);
   assert.equal(await q("row-navigation").isChecked(),true);
   assert.equal(await review.evaluate(key=>localStorage.getItem(key),themeKey),savedRaw);
   assert.equal(await review.evaluate(key=>localStorage.getItem(key),vaultKey),vaultRaw);
   // A stale selection is rejected even if the same name was removed externally.
   // In its own window, so that no storage event tells it.
   await review.evaluate(key=>localStorage.removeItem(key),vaultKey);
   await q("custom-apply").click();assert.match(await q("custom-status").textContent(),/Collection changed/);assert.deepEqual(await read(),curated);
   // Another window puts it back, and the list follows by itself.
   await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:vaultKey,raw:vaultRaw});
   await review.waitForFunction(()=>[...document.querySelector("#custom-family").options].some(o=>o.value==="Vault Desert"));await q("custom-family").selectOption("Vault Desert");await q("custom-apply").click();
   await q("atlas-reset").click();assert.equal(await q("atlas-family").inputValue(),"default");assert.equal(await review.evaluate(()=>document.documentElement.hasAttribute("data-gc-custom-preview")),false);
   assert.equal(await review.evaluate(key=>localStorage.getItem(key),themeKey),savedRaw);
   await review.reload();if(rtl)await review.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   assert.equal(await q("atlas-family").inputValue(),"tidal");assert.equal(await review.evaluate(()=>document.documentElement.hasAttribute("data-gc-custom-preview")),false);
   await review.locator(".aw-theme > summary").click();await review.locator(".aw-custom > summary").click();
   assert.equal(await q("custom-apply").isEnabled(),false);assert.equal(await q("atlas-save").isEnabled(),true);
   assert.ok(await review.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await review.close();
   await page.evaluate(key=>localStorage.removeItem(key),themeKey);
   console.log("PASS",engine,name,"Custom appearance qualified apply, system, accessibility, stale rejection, return and reload");
   await page.evaluate(key=>localStorage.setItem(key,'{"version":2,"themes":[]}'),vaultKey);
   await page.reload();await $("status").waitFor();
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   assert.match(await vs.textContent(),/invalid/);assert.equal(await save.isEnabled(),false);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),vaultKey),'{"version":2,"themes":[]}');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await capture("vault-invalid");
   await page.evaluate(key=>{localStorage.removeItem(key);localStorage.removeItem("unrelated-test");},vaultKey);
   await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Denied","SecurityError");}}));
   await page.reload();await $("status").waitFor();
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   assert.match(await vs.textContent(),/unavailable/);assert.equal(await save.isEnabled(),false);
   assert.equal(await $("export").isEnabled(),true);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await capture("vault-denied");
   console.log("PASS",engine,name,"Theme Vault explicit save, duplicate rejection, reload, load, remove, stale collection, invalid and denied storage");
   await page.close();assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Theme Studio paired validation, gated preview/export, transactional import");
  }finally{await c.close();}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
