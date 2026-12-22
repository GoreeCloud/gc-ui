import assert from "node:assert/strict";
export async function verifyCalendarWorkspace({browser,base}){
 const url=base+"/lab/calendar-workspace.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const change=(id,v)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))");
 const value=()=>ev('document.getElementById("ca-date").value');
 for(const width of [320,390,768,900,1152,1440]){
 await browser.setViewport(width,900);await browser.navigate(url);
 for(const theme of ["light","dark"]){
 await change("ca-theme",theme);await settle();assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 assert.equal(await ev('document.getElementById("ca-grid-section").hidden'),width===320);
 assert.equal(await value(),"2026-12-10");assert.equal(await ev('document.querySelectorAll("#ca-events button").length'),2);
 assert.ok(await ev('Array.from(document.querySelectorAll("#ca-grid button")).filter(b=>b.getClientRects().length).every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44})'));
 const cells=await ev(`(()=>{const shown=[...document.querySelectorAll("#ca-grid button")].filter(b=>b.getClientRects().length);
  return {contained:shown.every(b=>{const r=b.getBoundingClientRect();return [...b.querySelectorAll("span")].filter(e=>e.getClientRects().length).every(e=>{const q=document.createRange();q.selectNodeContents(e);const t=q.getBoundingClientRect(),x=t.width?t:e.getBoundingClientRect();return x.left>=r.left&&x.right<=r.right&&x.top>=r.top+2&&x.bottom<=r.bottom-2;});}),
   marked:shown.filter(b=>b.querySelector("[data-events]")).length,named:shown.filter(b=>/, [1-9]\\d* events?$/.test(b.getAttribute("aria-label"))).length,
   ring:getComputedStyle(document.querySelector(".ca-scope [aria-pressed=true]")).outlineStyle};})()`);
 assert.equal(cells.contained,true,"Calendar cell text leaves its box at "+width);assert.equal(cells.marked,cells.named);assert.equal(cells.marked,width===320?0:3);assert.equal(cells.ring,"none");
 await click("ca-all");assert.equal(await ev('document.querySelectorAll("#ca-events button").length'),4);await click("ca-day");
 }
 }
 await change("ca-date","2026-12-31");await click("ca-next");assert.equal(await value(),"2027-01-31");
 await click("ca-next");assert.equal(await value(),"2027-02-28");
 await click("ca-reset");assert.equal(await value(),"2026-12-10");
 await ev('document.querySelector("[data-event=notes]").focus();document.activeElement.click()');assert.equal(await ev('document.getElementById("ca-detail").hidden'),false);
 await click("ca-close");assert.equal(await ev("document.activeElement.dataset.event"),"notes");
 await ev('document.querySelector("[data-day][aria-pressed=true]").focus();document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true,cancelable:true}))');
 assert.equal(await value(),"2026-12-11");assert.equal(await ev("document.activeElement.dataset.day"),"2026-12-11");
 assert.equal(await ev('document.getElementById("ca-empty").hidden'),false);
 await browser.setViewport(320,900);await settle();assert.equal(await ev("document.activeElement.id"),"ca-date");
 await change("ca-date","2027-12-31");await click("ca-next");assert.equal(await value(),"2027-12-31");
 await change("ca-date","2026-01-01");await click("ca-prev");assert.equal(await value(),"2026-01-01");
 await browser.navigate(url);assert.equal(await value(),"2026-12-10");
 console.log("Calendar workspace: 12 layout/theme cases, date navigation, agenda, compact fallback, bounds and focus passed");
}
