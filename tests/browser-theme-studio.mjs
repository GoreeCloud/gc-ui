// Real browser tests for paired Theme Studio drafts. No remote requests.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {pathToFileURL} from "node:url";
import {createStudioDraft,importStudioTheme} from "../lab/theme-studio.js";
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
   const errors=[],parent=await c.newPage();parent.on("pageerror",e=>errors.push(e.message));
   await parent.goto(url+"/lab/theme-harmony.html");
   await parent.locator("#harmony-text").fill("#123456");
   const tab=c.waitForEvent("page");await parent.locator('a[href="./theme-studio.html"]').click();const page=await tab;
   page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(10000);
   await page.locator("#studio-status").waitFor();await page.setViewportSize({width,height});
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const $=id=>page.locator("#studio-"+id),ok="Qualified for sampled preview and export. 240 of 240 checks passed.";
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
   await check.click();assert.match(await $("status").textContent(),/^Both variants must pass/);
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
   await $("text").fill("invalid");await check.click();assert.equal(await $("export").isEnabled(),false);assert.equal(await $("preview").isEnabled(),false);assert.equal(await $("specimen").isVisible(),false);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.ok(await page.locator("#studio-fields input").evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).direction==="ltr"&&n.getBoundingClientRect().height>=44)));
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   await page.close();assert.equal(await parent.locator("#harmony-text").inputValue(),"#123456");assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"Theme Studio paired validation, gated preview/export, transactional import, original draft retained");
  }finally{await c.close();}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
