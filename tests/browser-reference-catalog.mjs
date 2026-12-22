import assert from "node:assert/strict";
export async function verifyReferenceCatalog({browser,base}){
 const url=base+"/lab/reference-catalog.html",ev=s=>browser.evaluate(s);
 const change=(id,value,event="change")=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event("+JSON.stringify(event)+",{bubbles:true}))})()");
 const count=()=>ev('document.querySelectorAll("[data-reference]:not([hidden])").length');
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await change("rc-theme",theme);
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.equal(await count(),7);
   assert.ok(await ev('Array.from(document.querySelectorAll(".rc-link"),a=>a.getBoundingClientRect().height).every(h=>h>=44)'));
   assert.equal(await ev('document.documentElement.dataset.gcTheme'),theme);
  }
 }
 await change("rc-query","queue playback","input");assert.equal(await count(),1);
 assert.equal(await ev('document.querySelector("[data-reference]:not([hidden]) h3").textContent'),"Listening library");
 await change("rc-category","productivity");assert.equal(await count(),0);
 assert.equal(await ev('document.getElementById("rc-empty").hidden'),false);
 await ev('document.getElementById("rc-clear").click()');assert.equal(await count(),7);
 assert.equal(await ev('document.activeElement.id'),"rc-query");
 await change("rc-category","productivity");assert.equal(await count(),3);
 await change("rc-category","discovery");assert.equal(await count(),3);
 await change("rc-category","spatial");assert.equal(await count(),1);
 await ev('document.getElementById("rc-clear").click()');
 const links=await ev('Array.from(document.querySelectorAll(".rc-link"),a=>a.href)');
 assert.equal(new Set(links).size,7);
 for(const link of links){
  assert.ok(link.startsWith(base+"/lab/"));await browser.navigate(link);
  assert.equal(await ev('document.querySelector("header a[href=\\\"./reference-catalog.html\\\"]").href'),url);
 }
 await browser.navigate(url);assert.equal(await count(),7);
 console.log("Reference catalog: 12 layout/theme cases, search/category, empty/reset and seven reciprocal destinations passed");
}
