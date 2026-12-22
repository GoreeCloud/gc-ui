import assert from "node:assert/strict";
import {join} from "node:path";

/** Real pointer/keyboard qualification of the local document library, not a consumer certification. */
export async function verifyCrossEngineWorkspace({page,base,scenario,engine,shots}){
 const response=await page.goto(base+"/lab/workspace-preview.html?view=files&theme="+scenario.appearance,{waitUntil:"domcontentloaded",timeout:15000});
 assert.equal(response?.status(),200);
 await page.waitForFunction(()=>document.body.dataset.workspaceReady==="true");
 if(scenario.rtl)await page.evaluate(()=>{document.documentElement.dir="rtl";document.documentElement.style.fontSize="200%";document.documentElement.dataset.gcTransparency="reduce"});
 const checkBounds=async()=>{
  const state=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,nav:document.querySelectorAll("nav").length,current:document.querySelectorAll("nav [aria-current=page]").length,targets:[...document.querySelectorAll(".atlas-row,nav a")].filter(e=>e.getBoundingClientRect().width>0).map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,left:r.left,right:r.right}})}));
  assert.ok(state.scroll<=state.width+1&&state.nav===1&&state.current===1&&state.targets.every(r=>r.w>=44&&r.h>=44&&r.left>=-1&&r.right<=state.width+1),engine+" "+scenario.name+" "+JSON.stringify(state));
 };
 await checkBounds();
 if(!scenario.rtl){
  const aligned=await page.locator(".atlas-tools form").evaluate(f=>{
   const input=f.querySelector("input").getBoundingClientRect(),clear=f.querySelector("button").getBoundingClientRect();
   return Math.abs((input.top+input.bottom)/2-(clear.top+clear.bottom)/2)<=2;
  });
  assert.equal(aligned,true,engine+" search clear action wraps unnecessarily");
 }
 const search=page.locator("#query");
 await search.fill("design");
 assert.equal(await page.locator(".atlas-row").count(),1);
 await page.locator("[data-id=design]").click();
 if(scenario.width<=760){
  assert.equal(await page.locator(".atlas-library").isVisible(),false);
  assert.equal(await page.locator(".atlas-inspector").isVisible(),true);
  assert.equal(await page.locator("#document-name").evaluate(e=>e===document.activeElement),true);
  await page.locator("#back-results").click();
  assert.equal(await page.locator(".atlas-library").isVisible(),true);
  assert.equal(await page.locator(".atlas-inspector").isVisible(),false);
  assert.equal(await page.locator("[data-id=design]").evaluate(e=>e===document.activeElement),true);
  await page.locator("[data-id=design]").click();
 }
 await page.locator("#draft").fill("Cross-engine local note");
 await page.locator("#note button[type=submit]").click();
 assert.match(await page.locator("#saved-note").textContent(),/Saved locally: Cross-engine local note/);
 await page.locator("#appearance").click();
 assert.equal(await page.locator("#draft").inputValue(),"Cross-engine local note");
 assert.equal(await page.locator("html").getAttribute("data-gc-theme"),scenario.appearance==="dark"?"light":"dark");
 await page.locator("#appearance").click();
 const actions=page.locator("#actions");
 // The menu intentionally closes on outside scrolling. Let the browser
 // finish bringing the trigger into view before opening via the keyboard.
 await actions.scrollIntoViewIfNeeded();
 await actions.focus();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await actions.evaluate(e=>e===document.activeElement),true);
 await page.keyboard.press("ArrowDown");
 assert.equal(await page.locator("#document-menu").evaluate(e=>e.matches(":popover-open")),true);
 assert.equal(await page.locator("[data-action=archive]").evaluate(e=>e===document.activeElement),true);
 await page.keyboard.press("Enter");
 await page.locator("#undo").waitFor({state:"visible"});
 assert.equal(await page.locator(".atlas-row").count(),0);
 assert.equal(await page.locator("#undo").evaluate(e=>e===document.activeElement),true);
 await page.locator("#undo").click();
 assert.equal(await page.locator(".atlas-row").count(),1);
 assert.match(await page.locator("#saved-note").textContent(),/Cross-engine local note/);
 await page.locator("nav [data-view=recent]").click();
 assert.equal(await page.locator("#destination").textContent(),"Recent");
 await page.locator("[data-id=design]").click();
 assert.match(await page.locator("#saved-note").textContent(),/Cross-engine local note/);
 await checkBounds();
 await page.locator("#note").evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
 await page.screenshot({path:join(shots,"gc-ui-"+engine+"-workspace-"+scenario.name+".png"),animations:"disabled"});
 console.log(engine+" "+scenario.name+" document library: search, focus, local note, appearance, keyboard archive, undo and route retention passed");
}
