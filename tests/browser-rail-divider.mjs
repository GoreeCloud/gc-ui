import assert from "node:assert/strict";
export async function verifyRailDivider({browser,base,directory,join}){
 const settle=expected=>browser.evaluate(`(async()=>{for(let i=0;i<40;i++){if(getComputedStyle(document.querySelector(".gc-lab-rail")).borderInlineEndColor===${JSON.stringify(expected)})return true;await new Promise(r=>setTimeout(r,50));}return false;})()`);
 for(const width of [820,1440])for(const theme of ["light","dark"]){
  await browser.setViewport(width,900,{dark:theme==="dark",reducedMotion:true});
  await browser.navigate(base+"/lab/");
  await browser.evaluate(`(async()=>{await import("/lab/app.js");const a=document.querySelector("#appearance"),c=document.querySelector("#contrast");a.value=${JSON.stringify(theme)};c.checked=false;a.dispatchEvent(new Event("change",{bubbles:true}));})()`);
  const read=()=>browser.evaluate(`(()=>{const rail=document.querySelector(".gc-lab-rail"),s=getComputedStyle(rail),r=getComputedStyle(document.documentElement);return {bg:s.backgroundColor,edge:s.borderInlineEndColor,border:s.borderInlineEndWidth,page:r.getPropertyValue("--gc-outline-soft").trim(),overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  assert.equal(await settle("rgb(89, 89, 89)"),true);let v=await read();assert.equal(v.bg,"rgb(28, 28, 28)");assert.equal(v.edge,"rgb(89, 89, 89)");assert.equal(v.border,"1px");assert.equal(v.overflow,false);
  assert.equal(v.page,theme==="light"?"#D2D2D2":"#595959");
  // Wait for actual foreground and backdrop, not just the already-correct rail.
  assert.equal(await browser.evaluate(`(async()=>{const expected=${JSON.stringify(theme==="dark"?"rgb(244, 244, 244)":"rgb(32, 32, 32)")};for(let i=0;i<40;i++){if(getComputedStyle(document.querySelector(".gc-lab-hero h1")).color===expected)return true;await new Promise(r=>setTimeout(r,50));}return false;})()`),true);
  await browser.screenshot(join(directory,"gc-ui-rail-divider-"+width+"-"+theme+".png"));
  await browser.evaluate('document.querySelector("#contrast").checked=true;document.querySelector("#contrast").dispatchEvent(new Event("change",{bubbles:true}))');
  assert.equal(await settle("rgb(168, 168, 168)"),true);v=await read();assert.equal(v.edge,"rgb(168, 168, 168)");assert.equal(v.border,"1px");
  await browser.evaluate('document.querySelector("#contrast").checked=false;document.querySelector("#contrast").dispatchEvent(new Event("change",{bubbles:true}))');
  assert.equal(await settle("rgb(89, 89, 89)"),true);assert.equal((await read()).edge,"rgb(89, 89, 89)");
 }
 await browser.setViewport(1440,900,{forcedColors:true,reducedMotion:true});
 await browser.navigate(base+"/lab/");
 const state=await browser.evaluate(`(async()=>{await import("/lab/app.js");document.querySelector("#contrast").checked=true;document.querySelector("#contrast").dispatchEvent(new Event("change",{bubbles:true}));const rail=document.querySelector(".gc-lab-rail"),s=getComputedStyle(rail),probe=document.createElement("span");probe.style.color="CanvasText";document.body.append(probe);const system=getComputedStyle(probe).color;probe.remove();return {forced:matchMedia("(forced-colors:active)").matches,edge:s.borderInlineEndColor,system,width:s.borderInlineEndWidth}})()`);
 assert.equal(state.forced,true);assert.equal(state.edge,state.system);assert.equal(state.width,"1px");
 await browser.screenshot(join(directory,"gc-ui-rail-divider-forced-colors.png"));
 console.log("Rail divider: four appearance/width cases, increased contrast and forced colors passed");
}
