import assert from "node:assert/strict";
export async function verifyComponentFamilies({browser,base,directory,join}){
 for(const [width,height,theme,forcedColors] of [[1440,900,"light",false],[390,844,"dark",false],[320,760,"light",true]]){
  await browser.setViewport(width,height,{dark:theme==="dark",forcedColors,reducedMotion:true});
  for(const family of ["buttons","composers","search","menus","styles"]){
   await browser.navigate(base+"/lab/component-families.html?family="+family+"&theme="+theme);
   assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.familyReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`),true);
   const state=JSON.parse(await browser.evaluate(`JSON.stringify({width:document.documentElement.scrollWidth,viewport:innerWidth,examples:document.querySelectorAll(".example").length,cards:document.querySelectorAll(".gc-card").length,targets:[...document.querySelectorAll("#work button")].filter(b=>b.getBoundingClientRect().width>0).map(b=>[b.getBoundingClientRect().width,b.getBoundingClientRect().height])})`));
   assert.ok(state.width<=width+1&&state.cards===0&&state.examples>=3,JSON.stringify({family,width,state}));
   assert.ok(state.targets.every(([w,h])=>w>=44&&h>=44),JSON.stringify({family,width,state}));
   await new Promise(r=>setTimeout(r,250));
   await browser.screenshot(join(directory,"gc-ui-families-"+family+"-"+width+".png"));
   if(family==="buttons"){
    assert.equal(await browser.evaluate(`(()=>{const buttons=[...document.querySelectorAll("#work button")];buttons.find(b=>b.textContent==="Create").click();const draft=document.querySelector('[aria-label="Local draft"]');draft.value="Sample draft";buttons.find(b=>b.textContent==="Preview").click();return document.querySelector(".local-preview").textContent==="Sample draft"})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const b=document.querySelector('[aria-label="Grid view"]');b.click();return b.getAttribute("aria-pressed")==="true"&&document.querySelector('[aria-label="List view"]').getAttribute("aria-pressed")==="false"})()`),true);
   }else if(family==="composers"){
    assert.equal(await browser.evaluate(`(()=>{return [...document.querySelectorAll(".gc-composer-family")].every(f=>{for(const i of f.querySelectorAll("input"))i.value=i.type==="email"?"sample@example.invalid":"Sample subject";const t=f.querySelector("textarea");t.value="Local draft";t.dispatchEvent(new Event("input",{bubbles:true}));f.requestSubmit();const output=f.querySelector(".local-preview");return t.value==="Local draft"&&!output.hidden&&output.textContent.includes("Local draft")&&document.querySelector("#status").textContent.includes("Nothing sent")})})()`),true);
    for(const kind of ["email","note"]){
     await browser.evaluate('document.querySelector(".gc-composer-family--'+kind+'").scrollIntoView({block:"center",behavior:"instant"})');
     await browser.screenshot(join(directory,"gc-ui-families-composer-"+kind+"-"+width+".png"));
    }
   }else if(family==="search"){
    assert.equal(await browser.evaluate(`(()=>{const s=document.querySelector(".gc-search-family--scoped");const i=s.querySelector("input");i.value="album";i.dispatchEvent(new Event("input",{bubbles:true}));const scope=s.querySelector("select");scope.value="Media";scope.dispatchEvent(new Event("change",{bubbles:true}));return s.parentElement.querySelectorAll("li").length===1&&s.parentElement.querySelector("li").textContent.includes("Family album")})()`),true);
    await browser.evaluate('document.querySelector(".gc-search-family--scoped").scrollIntoView({block:"center",behavior:"instant"})');
    await browser.screenshot(join(directory,"gc-ui-families-search-scoped-"+width+".png"));
   }else if(family==="menus"){
    assert.equal(await browser.evaluate(`(()=>{const b=document.querySelector("#work .gc-button");b.click();const menu=document.querySelector(".gc-menu");return menu.matches(":popover-open")&&menu.contains(document.activeElement)})()`),true);
    await browser.screenshot(join(directory,"gc-ui-families-menu-open-"+width+".png"));
    assert.equal(await browser.evaluate(`(()=>{document.activeElement.click();return document.querySelector("#status").textContent.includes("Inspect selected")})()`),true);
    for(const kind of ["descriptive","grouped"]){
     const select='.gc-family-menu--'+kind;
     await browser.evaluate('document.querySelector('+JSON.stringify(select)+').previousElementSibling.scrollIntoView({block:"center",behavior:"instant"})');
     await new Promise(r=>setTimeout(r,150));
     assert.equal(await browser.evaluate('(()=>{const m=document.querySelector('+JSON.stringify(select)+');m.previousElementSibling.click();return m.matches(":popover-open")})()'),true);
     await browser.screenshot(join(directory,"gc-ui-families-menu-"+kind+"-"+width+".png"));
     assert.equal(await browser.evaluate('(()=>{const m=document.querySelector('+JSON.stringify(select)+');m.querySelector("[data-action=Archive]").click();return m.parentElement.textContent.includes("Project brief · Archived")})()'),true);
    }
   }else {
    await browser.evaluate('document.querySelector(".gc-family-material--lens").scrollIntoView({block:"center",behavior:"instant"})');
    await browser.screenshot(join(directory,"gc-ui-families-style-lens-"+width+".png"));
    assert.equal(await browser.evaluate(`(()=>{document.querySelector(".gc-family-material--lens button").click();return document.querySelector("#status").textContent.includes("Lens material selected")})()`),true);
   }
  }
 }
}
