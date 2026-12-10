import assert from "node:assert/strict";
export async function verifyEditorialLibrary({browser,base}){
 const url=base+"/lab/editorial-library.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const article=id=>ev("Array.from(document.querySelectorAll('[data-article]')).find(b=>b.dataset.article==="+JSON.stringify(id)+"&&!b.closest('[hidden]')).click()");
 const change=(id,v,event="change")=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event("+JSON.stringify(event)+",{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))");
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await change("el-theme",theme);await settle();
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.equal(await ev('document.getElementById("el-feature").hidden'),false);
   assert.ok(await ev('Array.from(document.querySelectorAll("#el-browse button"),b=>b.getBoundingClientRect().height).every(h=>h>=44)'));
   await article("garden");assert.equal(await ev("document.activeElement.id"),"el-reader-title");
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));await click("el-back");
   assert.equal(await ev("document.activeElement.dataset.article"),"garden");
  }
 }
 await ev('document.querySelector("#el-filter summary").click()');assert.equal(await ev('document.getElementById("el-filter").open'),true);
 await change("el-topic","Nature");assert.equal(await ev('document.getElementById("el-feature").hidden'),true);
 assert.equal(await ev('document.querySelectorAll("#el-items button").length'),2);
 await change("el-query","walk","input");assert.equal(await ev('document.getElementById("el-count").textContent'),"1 article available · Nature · Search active");assert.equal(await ev('document.querySelectorAll("#el-items button").length'),1);
 await article("walk");await click("el-save");assert.equal(await ev('document.getElementById("el-save").getAttribute("aria-pressed")'),"true");
 const size=()=>ev('parseFloat(getComputedStyle(document.getElementById("el-body")).fontSize)');
 const standard=await size();await change("el-size","large");assert.ok(await size()>standard);await click("el-back");
 assert.equal(await ev("document.activeElement.dataset.article"),"walk");await click("el-saved");
 assert.equal(await ev('document.getElementById("el-query").value'),"");
 assert.equal(await ev('document.querySelectorAll("#el-items button").length'),2);
 await article("walk");await click("el-save");await click("el-back");assert.equal(await ev("document.activeElement.id"),"el-title");
 assert.equal(await ev('document.querySelectorAll("#el-items button").length'),1);
 await click("el-discover");assert.equal(await ev('document.getElementById("el-query").value'),"walk");
 await change("el-query","no matches","input");assert.equal(await ev('document.getElementById("el-empty").hidden'),false);
 await browser.navigate(url);await click("el-saved");assert.equal(await ev('document.querySelectorAll("#el-items button").length'),1);
 console.log("Editorial library: 12 layout/theme cases, reader, search/topic isolation, saving, removal, focus and reload passed");
}
