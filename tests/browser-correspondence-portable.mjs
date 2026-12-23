import {verifyReferenceCatalog} from "./browser-reference-catalog.mjs";
import {verifyCalendarWorkspace} from "./browser-calendar-workspace.mjs";
import {verifyGalleryWorkspace} from "./browser-gallery-workspace.mjs";
import {verifyMediaLibrary} from "./browser-media-library.mjs";
import {verifySpatialWorkspace} from "./browser-spatial-workspace.mjs";
import {verifyEditorialLibrary} from "./browser-editorial-library.mjs";
import assert from "node:assert/strict";
import {verifyTaskWorkspace} from "./browser-task-workspace.mjs";
import {verifyNotesWorkspace} from "./browser-notes-workspace.mjs";
import {verifyCharts} from "./browser-charts.mjs";
import {verifyCorrespondence} from "./browser-correspondence.mjs";

/** Run the same correspondence assertions with the existing Playwright lab runtime. */
export async function verifyCorrespondencePortable({browser,base,engine}){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,serviceWorkers:"block"});
  try{
    // WebKit exposes local object URLs to the interception layer. Allow only
    // this loopback origin's generated audio blobs, not remote destinations.
    await ctx.route("**/*",route=>{const url=route.request().url();return url.startsWith(base+"/")||url.startsWith("blob:"+base+"/")?route.continue():route.abort("blockedbyclient");});
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(String(e).slice(0,300)));
    const adapter={
      evaluate:expression=>page.evaluate(expression),
      setViewport:(width,height)=>page.setViewportSize({width,height}),
      navigate:async url=>{
        const response=await page.goto(url,{waitUntil:"load",timeout:15000});
        assert.equal(response?.status(),200);
        await page.locator(url.includes("/reference-catalog.html")?".rc-link":url.includes("/calendar-workspace.html")?"#ca-grid button":url.includes("/gallery-workspace.html")?"#gw-grid button":url.includes("/media-library.html")?"#ml-list button":url.includes("/spatial-workspace.html")?"#sp-list button":url.includes("/editorial-library.html")?"#el-items button":url.includes("/task-workspace.html")?"#tw-items button":url.includes("/notes-workspace.html")?"#nw-list button":url.includes("/charts.html")?"#ch-day":"#cw-messages button").first().waitFor({state:"attached"});
      }
    };
    await verifyCorrespondence({browser:adapter,base});
    await adapter.setViewport(1440,900);await adapter.navigate(base+"/lab/correspondence-workspace.html");
    const handle=page.locator("#cw-nav-divider");
    const bounds=await handle.boundingBox();
    assert.ok(bounds&&bounds.width>0);
    const x=bounds.x+bounds.width/2,y=bounds.y+50;
    const navWidth=()=>page.locator("#cw-nav").evaluate(el=>el.getBoundingClientRect().width);
    assert.equal(await navWidth(),240);
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+31,y,{steps:3});
    assert.equal(await navWidth(),271);
    await page.keyboard.press("Escape");assert.equal(await navWidth(),240);await page.mouse.up();
    await handle.focus();await page.keyboard.press("ArrowRight");assert.equal(await navWidth(),248);
    await verifyTaskWorkspace({browser:adapter,base});
    await page.locator('[data-task="garden"]').focus();await page.keyboard.press("Space");
    assert.equal(await page.locator("#tw-title").evaluate(el=>document.activeElement===el),true);
    await page.locator("#tw-complete").focus();await page.keyboard.press("Space");
    assert.equal(await page.locator("#tw-state").textContent(),"Completed");
    await page.locator("#tw-back").focus();await page.keyboard.press("Space");
    assert.equal(await page.locator('[data-task="garden"]').evaluate(el=>document.activeElement===el),true);
    await verifyNotesWorkspace({browser:adapter,base});
    await verifyCharts({browser:adapter,base});
    await verifyEditorialLibrary({browser:adapter,base});
    await verifySpatialWorkspace({browser:adapter,base});
    await verifyReferenceCatalog({browser:adapter,base});
    await adapter.setViewport(390,900);await adapter.navigate(base+"/lab/reference-catalog.html");
    await page.locator('.rc-link').first().focus();await page.keyboard.press("Enter");
    await page.waitForURL(base+"/lab/correspondence-workspace.html");
    await page.locator('header a[href="./reference-catalog.html"]').focus();await page.keyboard.press("Enter");
    await page.waitForURL(base+"/lab/reference-catalog.html");
    const staticContext=await browser.newContext({javaScriptEnabled:false,serviceWorkers:"block",viewport:{width:390,height:900}});
    try {
      await staticContext.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort("blockedbyclient"));
      const staticPage=await staticContext.newPage();await staticPage.goto(base+"/lab/reference-catalog.html");
      assert.equal(await staticPage.locator('.rc-link:visible').count(),8);
      assert.equal(await staticPage.locator('#rc-controls').isVisible(),false);
      assert.equal(await staticPage.locator('#rc-appearance').isVisible(),false);
      await staticPage.locator('.rc-link').first().click();await staticPage.waitForURL(base+"/lab/correspondence-workspace.html");
    } finally {await staticContext.close();}
    console.log(engine+" catalog: actual keyboard navigation and no-JavaScript link fallback passed");
    await verifyCalendarWorkspace({browser:adapter,base});
    await adapter.setViewport(1440,900);await adapter.navigate(base+"/lab/calendar-workspace.html");await page.locator("[data-day][aria-pressed=true]").focus();await page.keyboard.press("ArrowRight");assert.equal(await page.locator("#ca-date").inputValue(),"2026-12-11");
    await verifyGalleryWorkspace({browser:adapter,base});
    await adapter.navigate(base+"/lab/gallery-workspace.html");await page.locator("[data-art=hills]").focus();await page.keyboard.press("Space");assert.equal(await page.locator("#gw-title").textContent(),"Quiet hills");await page.keyboard.press("Escape");assert.equal(await page.locator("[data-art=hills]").evaluate(el=>document.activeElement===el),true);
    await verifyMediaLibrary({browser:adapter,base});
    await page.locator("#ml-play").focus();await page.keyboard.press("Space");
    await page.waitForFunction(()=>!document.getElementById("ml-audio").paused&&document.getElementById("ml-audio").currentTime>0,{},{timeout:5000});
    await page.keyboard.press("Space");await page.waitForFunction(()=>document.getElementById("ml-audio").paused);
    assert.deepEqual(errors,[],engine+" uncaught workspace errors");
    console.log(engine+" correspondence: portable suite and actual pointer/keyboard cancellation passed");
  } finally {await ctx.close();}
}
