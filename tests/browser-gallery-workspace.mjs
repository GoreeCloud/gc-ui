import assert from "node:assert/strict";
export async function verifyGalleryWorkspace({browser,base}){
 const url=base+"/lab/gallery-workspace.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const art=id=>ev("document.querySelector('[data-art="+id+"]').click()");
 const change=(id,v)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))");
 const title=()=>ev('document.getElementById("gw-title").textContent');
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await change("gw-theme",theme);await settle();
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.ok(await ev('Array.from(document.querySelectorAll("#gw-grid button"),b=>b.getBoundingClientRect()).every(r=>r.width>=44&&r.height>=44)'));
   await art("hills");assert.equal(await title(),"Quiet hills");assert.equal(await ev("document.activeElement.id"),"gw-title");
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.equal(await ev('document.querySelector("#gw-stage svg").getAttribute("role")'),"img");
   await click("gw-back");assert.equal(await ev("document.activeElement.dataset.art"),"hills");
  }
 }
 await change("gw-density","large");assert.equal(await ev('document.getElementById("gw-grid").dataset.density'),"large");
 await change("gw-album","nature");assert.equal(await ev('document.querySelectorAll("#gw-grid button").length'),2);
 await art("hills");await click("gw-prev");assert.equal(await title(),"Quiet hills");
 await change("gw-zoom","detail");assert.equal(await ev('document.querySelector("#gw-stage svg").getAttribute("viewBox")'),"80 50 160 100");
 await click("gw-info");assert.equal(await ev('document.getElementById("gw-details").hidden'),false);
 await click("gw-next");assert.equal(await title(),"Blue hour");assert.equal(await ev('document.getElementById("gw-status").textContent'),"Blue hour, 2 of 2");assert.equal(await ev('document.getElementById("gw-zoom").value'),"fit");
 await click("gw-next");assert.equal(await title(),"Blue hour");
 await click("gw-back");assert.equal(await ev("document.activeElement.dataset.art"),"hills");
 await change("gw-album","favorites");assert.equal(await ev('document.querySelectorAll("#gw-grid button").length'),1);
 await art("lake");await click("gw-favorite");await click("gw-back");assert.equal(await ev("document.activeElement.id"),"gw-heading");
 assert.equal(await ev('document.getElementById("gw-empty").hidden'),false);
 await browser.navigate(url);await change("gw-album","favorites");assert.equal(await ev('document.querySelectorAll("#gw-grid button").length'),1);
 console.log("Gallery workspace: 12 layout/theme cases, grid density, filtered viewer, crop, metadata, favorites and focus passed");
}
