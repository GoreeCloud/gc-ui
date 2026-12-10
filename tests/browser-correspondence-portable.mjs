import assert from "node:assert/strict";
import {verifyCorrespondence} from "./browser-correspondence.mjs";

/** Run the same correspondence assertions with the existing Playwright lab runtime. */
export async function verifyCorrespondencePortable({browser,base,engine}){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,serviceWorkers:"block"});
  try{
    await ctx.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort("blockedbyclient"));
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(String(e).slice(0,300)));
    const adapter={
      evaluate:expression=>page.evaluate(expression),
      setViewport:(width,height)=>page.setViewportSize({width,height}),
      navigate:async url=>{
        const response=await page.goto(url,{waitUntil:"load",timeout:15000});
        assert.equal(response?.status(),200);
        await page.locator("#cw-messages button").first().waitFor({state:"attached"});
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
    assert.deepEqual(errors,[],engine+" uncaught correspondence errors");
    console.log(engine+" correspondence: portable suite and actual pointer/keyboard cancellation passed");
  } finally {await ctx.close();}
}
