import assert from "node:assert/strict";
export async function verifySpatialWorkspace({browser,base}){
 const url=base+"/lab/spatial-workspace.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const select=(id,v)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))");
 const state=()=>ev('({box:document.getElementById("sp-drawing").getAttribute("viewBox").split(" ").map(Number),zoom:document.getElementById("sp-zoom").textContent,title:document.getElementById("sp-detail-title").textContent})');
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await select("sp-theme",theme);await settle();
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.equal((await state()).zoom,"100%");
   assert.ok(await ev('Array.from(document.querySelectorAll("#sp-markers button:not([hidden]),#sp-list button"),b=>b.getBoundingClientRect()).every(r=>r.height>=44&&r.width>=44)'));
   await ev('document.querySelector("#sp-list [data-place=garden]").click()');assert.equal((await state()).title,"Community garden");
   await click("sp-in");await click("sp-in");await click("sp-in");assert.equal((await state()).zoom,"200%");
   await ev('if(!document.getElementById("sp-pan").open)document.querySelector("#sp-pan summary").click()');
   assert.equal(await ev('document.getElementById("sp-pan").open'),true);
   await click("sp-center");const [x,y,w,h]=(await state()).box;assert.ok(x>=0&&y>=0&&x+w<=600&&y+h<=360);
   await click("sp-reset");assert.deepEqual((await state()).box,[0,0,600,360]);
  }
 }
 await ev('document.querySelector("#sp-markers [data-place=bench]").click()');assert.equal((await state()).title,"Meadow bench");
 assert.equal(await ev('document.querySelector("#sp-list [data-place=bench]").getAttribute("aria-pressed")'),"true");
 await select("sp-filter","nature");assert.equal((await state()).title,"Pond overlook");
 assert.equal(await ev('document.querySelector("#sp-markers [data-place=bench]").hidden'),true);
 await ev('document.getElementById("sp-pan").open=true');
 await click("sp-in");await click("sp-in");await click("sp-center");
 for(let i=0;i<12;i++)await ev('document.querySelector("[data-pan=left]").click()');
 assert.equal((await state()).box[0],0);
 for(let i=0;i<12;i++)await ev('document.querySelector("[data-pan=right]").click()');
 assert.equal((await state()).box[0],300);
 await click("sp-reset");await select("sp-filter","all");
 await ev('document.querySelector("#sp-markers [data-place=pond]").focus()');await click("sp-in");await click("sp-in");
 assert.equal(await ev('document.activeElement.closest("#sp-list")!==null'),true);
 await browser.navigate(url);assert.equal((await state()).zoom,"100%");assert.equal((await state()).title,"Pond overlook");
 console.log("Spatial workspace: 12 layout/theme cases, synchronized selection/filter, bounded pan/zoom, reset and focus passed");
}
