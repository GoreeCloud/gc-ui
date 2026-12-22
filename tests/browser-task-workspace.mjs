import assert from "node:assert/strict";
export async function verifyTaskWorkspace({browser,base}){
 const url=base+"/lab/task-workspace.html",ev=s=>browser.evaluate(s);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click()");
 const task=id=>ev("document.querySelector('[data-task="+id+"]').click()");
 const change=(id,value,event="change")=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event("+JSON.stringify(event)+",{bubbles:true}))})()");
 const settle=()=>ev("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))");
 const state=()=>ev('({mode:document.getElementById("tw-workspace").dataset.layout,panes:["nav","list","detail"].map(id=>!document.getElementById("tw-"+id).hidden),scroll:document.documentElement.scrollWidth,width:innerWidth,title:document.getElementById("tw-title").textContent,focus:document.activeElement.id})');
 for(const width of [320,390,768,900,1152,1440]){
  await browser.setViewport(width,900);await browser.navigate(url);
  for(const theme of ["light","dark"]){
   await change("tw-theme",theme);await settle();
   const s=await state();assert.equal(s.mode,width>=900?"three":width>=768?"split":"compact");
   assert.ok(s.scroll<=width+1);assert.equal(await ev('document.documentElement.dataset.gcTheme'),theme);
   assert.ok(await ev('Array.from(document.querySelectorAll("#tw-items button"),b=>b.getBoundingClientRect().height).every(h=>h>=44)'));
   if(s.mode!=="compact")assert.ok(await ev('document.getElementById("tw-detail").getBoundingClientRect().width>=400'));
  }
 }
 await task("pantry");assert.equal((await state()).title,"Organize pantry");
 await change("tw-filter","open");await click("tw-complete");assert.equal((await state()).focus,"tw-list-title");
 assert.equal(await ev('document.querySelector("[data-task=pantry]")'),null);
 await change("tw-filter","done");await task("pantry");await click("tw-complete");assert.equal((await state()).focus,"tw-list-title");
 await change("tw-filter","all");await change("tw-search","pantry","input");assert.equal(await ev('document.querySelectorAll("#tw-items button").length'),1);
 await ev('document.querySelector("[data-project=learning]").click()');assert.equal(await ev('document.getElementById("tw-search").value'),"");
 await ev('document.querySelector("[data-project=home]").click()');assert.equal(await ev('document.getElementById("tw-search").value'),"pantry");
 await change("tw-search","no match","input");assert.equal(await ev('document.getElementById("tw-empty").hidden'),false);
 await change("tw-search","","input");await task("pantry");
 const constrain=async w=>{await ev('document.getElementById("tw-workspace").style.inlineSize='+JSON.stringify(w+"px"));await settle();};
 await ev('document.querySelector("[data-project=home]").focus()');await constrain(811);
 assert.equal((await state()).mode,"split");assert.equal((await state()).focus,"tw-project");
 await ev('document.getElementById("tw-search").focus()');await constrain(635);
 assert.equal((await state()).mode,"compact");assert.deepEqual((await state()).panes,[false,true,false]);
 await task("pantry");assert.equal((await state()).focus,"tw-title");assert.deepEqual((await state()).panes,[false,false,true]);
 await click("tw-back");assert.equal(await ev("document.activeElement.dataset.task"),"pantry");
 await constrain(636);assert.equal((await state()).mode,"split");
 await constrain(812);assert.equal((await state()).mode,"three");assert.equal((await state()).title,"Organize pantry");
 await browser.setViewport(390,900);await browser.navigate(url);await click("tw-complete");assert.equal(await ev('document.querySelector("[data-task=garden]").dataset.done'),"false");await task("garden");assert.equal((await state()).focus,"tw-title");
 await click("tw-complete");assert.equal(await ev('document.getElementById("tw-state").textContent'),"Completed");
 await click("tw-back");assert.equal(await ev("document.activeElement.dataset.task"),"garden");
 await browser.navigate(url);assert.equal(await ev('document.querySelector("[data-task=garden]").dataset.done'),"false");
 console.log("Task workspace: 12 layout/theme cases, project-scoped search/filter, completion, focus and embedded capacity passed");
}
