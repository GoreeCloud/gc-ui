import assert from "node:assert/strict";
export async function verifyMediaLibrary({browser,base}){
 const url=base+"/lab/media-library.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const change=(id,v,event="change")=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event("+JSON.stringify(event)+",{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))");
 const ready=()=>ev('new Promise((resolve,reject)=>{const a=document.getElementById("ml-audio");if(a.readyState>=1)return resolve(a.duration);const t=setTimeout(()=>reject(Error("preview metadata timeout")),5000);a.addEventListener("loadedmetadata",()=>{clearTimeout(t);resolve(a.duration)},{once:true});})');
 const title=()=>ev('document.getElementById("ml-now-title").textContent');
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await change("ml-theme",theme);await settle();
   assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
   assert.ok(await ev('document.getElementById("ml-play").getBoundingClientRect().bottom<=innerHeight'));
   assert.equal(await title(),"Morning air");
   assert.equal(await ready(),8);assert.equal(await ev('document.getElementById("ml-audio").paused'),true);
   assert.ok(await ev('Array.from(document.querySelectorAll(".ml-main button"),b=>b.getBoundingClientRect().height).every(h=>h>=44)'));
  }
 }
 await click("ml-prev");assert.equal(await title(),"Morning air");
 await ev('document.querySelector("#ml-list [data-track=still]").focus();document.activeElement.click()');
 assert.equal(await title(),"Still water");assert.equal(await ready(),10);
 assert.equal(await ev("document.activeElement.dataset.track"),"still");
 await change("ml-position","4","input");assert.ok(await ev('Math.abs(document.getElementById("ml-audio").currentTime-4)<0.2'));
 await ev('document.querySelector("[data-collection=pulse]").click()');
 assert.equal(await ev('document.querySelectorAll("#ml-list button").length'),1);
 assert.equal(await ev('document.querySelectorAll("#ml-queue-list button").length'),3);
 assert.equal(await title(),"Still water");
 await click("ml-next");assert.equal(await title(),"Soft pulse");assert.equal(await ready(),6);
 await click("ml-next");assert.equal(await title(),"Soft pulse");
 assert.equal(await ev('document.getElementById("ml-next").getAttribute("aria-disabled")'),"true");
 await change("ml-search","not found","input");assert.equal(await ev('document.getElementById("ml-empty").hidden'),false);
 await click("ml-prev");assert.equal(await title(),"Still water");
 assert.equal(await ev('document.getElementById("ml-audio").paused'),true);
 await browser.navigate(url);assert.equal(await title(),"Morning air");assert.equal(await ev('document.getElementById("ml-search").value'),"");
 console.log("Media library: 12 layout/theme cases, PCM metadata, queue, filter, seek, focus, reload and no autoplay passed");
}
