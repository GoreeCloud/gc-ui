// Opt-in actual browser verification using an already installed Playwright module.
import assert from "node:assert/strict";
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
   if(rtl)await page.evaluate(scale=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize=scale*100+"%";},scale);
   const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(await noOverflow(),name+" document overflow");
   const mark=page.locator('.aw-tools [data-aw-action="review.mark"]'),reopen=page.locator('.aw-tools [data-aw-action="review.reopen"]'),refresh=page.locator('.aw-tools [data-aw-action="review.refresh"]');
   const dialog=page.locator("#action-dialog"), menu=page.locator("#action-menu");
   assert.equal(await mark.getAttribute("aria-disabled"),"true");
   await page.locator("#row-navigation").check();
   await page.locator("#row-motion").check();
   assert.equal(await mark.getAttribute("aria-disabled"),"false");
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-queue.png"),fullPage:true});
   await mark.click();await page.waitForFunction(()=>document.querySelector("#review-count").textContent==="2 of 5 reviewed");
   assert.equal(await mark.getAttribute("aria-disabled"),"true");
   assert.equal(await reopen.getAttribute("aria-disabled"),"false");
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
   if(shots)await page.screenshot({path:resolve(shots,engine+"-"+name+"-history.png"),fullPage:true});
   assert.ok(await noOverflow());assert.deepEqual(errors,[]);
   console.log("PASS",engine,name,"toolbar/menu/palette, selection, availability, cancellation, geometry");
  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
