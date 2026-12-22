import assert from "node:assert/strict";
export async function verifyComponentFamilies({browser,base,directory,join}){
 for(const [width,height,theme,forcedColors] of [[1440,900,"light",false],[390,844,"dark",false],[320,760,"light",true]]){
  await browser.setViewport(width,height,{dark:theme==="dark",forcedColors,reducedMotion:true});
  for(const family of ["buttons","composers","search","menus","styles","toolbars"]){
   await browser.navigate(base+"/lab/component-families.html?family="+family+"&theme="+theme);
   assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.familyReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`),true);
   const state=JSON.parse(await browser.evaluate(`JSON.stringify({width:document.documentElement.scrollWidth,viewport:innerWidth,examples:document.querySelectorAll(".example").length,cards:document.querySelectorAll(".gc-card").length,targets:[...document.querySelectorAll("#work button")].filter(b=>b.getBoundingClientRect().width>0).map(b=>[b.getBoundingClientRect().width,b.getBoundingClientRect().height])})`));
   assert.ok(state.width<=width+1&&state.cards===0&&state.examples>=3,JSON.stringify({family,width,state}));
   assert.ok(state.targets.every(([w,h])=>w>=44&&h>=44),JSON.stringify({family,width,state}));
   await new Promise(r=>setTimeout(r,250));
   await browser.screenshot(join(directory,"gc-ui-families-"+family+"-"+width+".png"));
   const finish=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const s=(q,p)=>[...document.querySelectorAll(q)].map(n=>getComputedStyle(n)[p]);return {toolbar:s(".gc-family-toolbar--inline","borderBottomStyle"),weights:s(".gc-composer-family textarea,.gc-composer-family input","fontWeight"),lastRows:s(".local-results li:last-child,.local-view li:last-child,.gc-toolbar-selection__row:last-child","borderBottomStyle")}})())`));
   if(!forcedColors)assert.ok(finish.toolbar.every(x=>x==="none"),"a one-sided border curves under the document toolbar");
   assert.ok(finish.weights.every(x=>x==="400"),"typed text must not inherit label weight");
   assert.ok(finish.lastRows.every(x=>x==="none"),"a list ends in a doubled divider");
   if(family==="buttons"){
    assert.equal(await browser.evaluate(`(()=>{const buttons=[...document.querySelectorAll("#work button")];buttons.find(b=>b.textContent==="Create").click();const draft=document.querySelector('[aria-label="Local draft"]');draft.value="Sample draft";buttons.find(b=>b.textContent==="Preview").click();return document.querySelector(".local-preview").textContent==="Sample draft"})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const b=document.querySelector('[aria-label="Grid view"]');b.click();return b.getAttribute("aria-pressed")==="true"&&document.querySelector('[aria-label="List view"]').getAttribute("aria-pressed")==="false"})()`),true);
    await browser.evaluate('document.querySelector(".gc-split-action").scrollIntoView({block:"center",behavior:"instant"})');
    await new Promise(r=>setTimeout(r,100));
    assert.equal(await browser.evaluate(`(()=>{const b=document.querySelector('[aria-label="More draft actions"]');b.click();return document.querySelector("#split-draft-menu").matches(":popover-open")})()`),true);
    await browser.screenshot(join(directory,"gc-ui-families-split-open-"+width+".png"));
    const splitResult=await browser.evaluate(`(()=>{const m=document.querySelector("#split-draft-menu");const before=m.matches(":popover-open");m.querySelector("button").click();return JSON.stringify({before,after:m.matches(":popover-open"),preview:document.querySelector(".local-preview").textContent,status:document.querySelector("#status").textContent})})()`);
    assert.ok(JSON.parse(splitResult).preview.includes("characters"),splitResult);
    await browser.evaluate(`document.querySelector('[aria-label="More draft actions"]').focus()`);
    await browser.pressFamilyKey("ArrowDown");
    assert.equal(await browser.evaluate('document.activeElement.dataset.action'),"Inspect draft");
    await browser.pressFamilyKey("Escape");
    assert.equal(await browser.evaluate('document.activeElement.getAttribute("aria-label")'),"More draft actions");
   }else if(family==="composers"){
    assert.equal(await browser.evaluate(`(()=>{return [...document.querySelectorAll(".gc-composer-family")].every(f=>{for(const i of f.querySelectorAll("input:not([type=file])"))i.value=i.type==="email"?"sample@example.invalid":"Sample subject";const t=f.querySelector("textarea");t.value="Local draft";t.dispatchEvent(new Event("input",{bubbles:true}));f.requestSubmit();const output=f.querySelector(".local-preview");return t.value==="Local draft"&&!output.hidden&&output.textContent.includes("Local draft")&&document.querySelector("#status").textContent.includes("Nothing sent")})})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--media"),p=f.querySelector('[type=file]'),d=new DataTransfer();d.items.add(new File(["hello"],"sample.txt",{type:"text/plain"}));p.files=d.files;p.dispatchEvent(new Event("change"));f.requestSubmit();return f.querySelector(".gc-attachment-list li").textContent.includes("sample.txt")&&f.querySelector(".local-preview").textContent.includes("Local attachment: sample.txt")})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--note"),t=f.querySelector("textarea");t.value="draft";t.setSelectionRange(0,5);f.querySelector(".gc-composer-format button").click();return t.value==="**draft**"&&t.selectionStart===2&&t.selectionEnd===7&&document.activeElement===t&&f.querySelector(".local-preview").hidden})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--note");f.requestSubmit();return f.querySelector(".local-preview").textContent==="**draft**"})()`),true);
    for(const kind of ["email","note","media","reply"]){
     await browser.evaluate('document.querySelector(".gc-composer-family--'+kind+'").scrollIntoView({block:"center",behavior:"instant"})');
     await browser.screenshot(join(directory,"gc-ui-families-composer-"+kind+"-"+width+".png"));
    }
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--media");f.querySelector(".gc-attachment-list button").click();return !f.querySelector(".gc-attachment-list li")&&f.querySelector(".local-preview").hidden&&f.querySelector(".local-preview").textContent===""&&document.activeElement===f.querySelector('[type=file]')})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--media"),p=f.querySelector('[type=file]'),d=new DataTransfer();d.items.add(new File(["a"],"a.txt"));d.items.add(new File(["b"],"b.txt"));p.files=d.files;p.dispatchEvent(new Event("change"));f.requestSubmit();f.querySelector(".gc-attachment-list button").click();return document.activeElement.getAttribute("aria-label")==="Remove b.txt"&&f.querySelector(".local-preview").hidden})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--media");[...f.querySelectorAll("button")].find(b=>b.textContent==="Remove all attachments").click();return !f.querySelector(".gc-attachment-list li")&&document.activeElement===f.querySelector('[type=file]')})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const f=document.querySelector(".gc-composer-family--email"),i=f.querySelector("input");i.value="new@example.invalid";i.dispatchEvent(new Event("input",{bubbles:true}));return f.querySelector(".local-preview").hidden&&f.querySelector(".local-preview").textContent===""})()`),true);
   }else if(family==="search"){
    assert.equal(await browser.evaluate(`(()=>{const s=document.querySelector(".gc-search-family--scoped");const i=s.querySelector("input");i.value="album";i.dispatchEvent(new Event("input",{bubbles:true}));const scope=s.querySelector("select");scope.value="Media";scope.dispatchEvent(new Event("change",{bubbles:true}));return s.parentElement.querySelectorAll("li").length===1&&s.parentElement.querySelector("li").textContent.includes("Family album")})()`),true);
    assert.equal(await browser.evaluate(`(()=>{const s=document.querySelector(".gc-search-family--scoped"),i=s.querySelector("input"),n=()=>s.parentElement.querySelectorAll("li").length;i.dispatchEvent(new CompositionEvent("compositionstart"));i.value="no match";i.dispatchEvent(new InputEvent("input",{isComposing:true}));const deferred=n()===1;i.dispatchEvent(new CompositionEvent("compositionend"));const applied=n()===0;i.value="album";i.dispatchEvent(new Event("input"));return deferred&&applied&&n()===1})()`),true);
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
    await browser.evaluate('document.querySelector(".gc-context-target").scrollIntoView({block:"center",behavior:"instant"})');
    await new Promise(r=>setTimeout(r,100));
    assert.equal(await browser.evaluate(`(()=>{document.querySelector(".gc-context-target").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2,clientX:innerWidth-2,clientY:innerHeight-2}));return document.querySelector("#selection-context-menu").matches(":popover-open")})()`),true);
    const bounds=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const r=document.querySelector("#selection-context-menu").getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom}})())`));
    assert.ok(bounds.left>=0&&bounds.top>=0&&bounds.right<=width+1&&bounds.bottom<=height+1,JSON.stringify(bounds));
    await browser.screenshot(join(directory,"gc-ui-families-context-open-"+width+".png"));
    assert.equal(await browser.evaluate(`(()=>{document.querySelector("#selection-context-menu button").click();return document.querySelector(".gc-context-target").textContent.includes("Archived")})()`),true);
    await browser.evaluate('document.querySelector(".gc-context-target button").focus()');
    await browser.pressFamilyKey("ArrowDown");
    assert.equal(await browser.evaluate('document.activeElement.dataset.action'),"Restore");
    await browser.pressFamilyKey("Enter");
    assert.equal(await browser.evaluate('document.querySelector(".gc-context-target").textContent.includes("Active")'),true);
   }else if(family==="toolbars"){
    assert.equal(await browser.evaluate(`(()=>{const b=document.querySelector(".gc-family-toolbar--inline"),t=document.querySelector('[aria-label="Toolbar sample document"]');b.querySelector("button").click();const added=t.value.includes("New section");b.querySelectorAll("button")[1].click();return added&&t.value==="Project brief"})()`),true);
    await browser.evaluate('document.querySelector(".gc-family-toolbar--floating button").focus()');
    await browser.pressFamilyKey("ArrowRight");
    assert.equal(await browser.evaluate('document.querySelector(".local-view").dataset.view'),"grid");
    assert.equal(await browser.evaluate(`(()=>{const list=document.querySelector(".gc-toolbar-selection"),bar=document.querySelector(".gc-family-toolbar--contextual");list.querySelector("input").click();return bar.textContent.includes("1 selected")&&!bar.querySelector("button").disabled})()`),true);
    await browser.evaluate('document.querySelector(".gc-family-toolbar--contextual").scrollIntoView({block:"center",behavior:"instant"})');
    await browser.screenshot(join(directory,"gc-ui-families-toolbar-selection-"+width+".png"));
    assert.equal(await browser.evaluate(`(()=>{const bar=document.querySelector(".gc-family-toolbar--contextual");bar.querySelector("button").click();return document.querySelector(".gc-toolbar-selection").textContent.includes("Archived")&&bar.querySelector("button").disabled})()`),true);
   }else {
    await browser.evaluate('document.querySelector(".gc-family-material--lens").scrollIntoView({block:"center",behavior:"instant"})');
    await browser.screenshot(join(directory,"gc-ui-families-style-lens-"+width+".png"));
    assert.equal(await browser.evaluate(`(()=>{document.querySelector(".gc-family-material--lens button").click();return document.querySelector("#status").textContent.includes("Lens material selected")})()`),true);
   }
  }
 }
 // Direction and enlarged text stress; native controls stay reachable.
 await browser.setViewport(390,844,{dark:true,reducedMotion:true});
 for(const family of ["buttons","composers","search","menus","styles","toolbars"]){
  await browser.navigate(base+"/lab/component-families.html?family="+family+"&theme=dark");
  assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.familyReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`),true);
  const result=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const root=document.documentElement;root.dir="rtl";root.style.fontSize="200%";root.dataset.gcTransparency="reduce";const buttons=[...document.querySelectorAll("#work button")].filter(b=>b.getBoundingClientRect().width>0);return {width:root.scrollWidth,viewport:root.clientWidth,targets:buttons.map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height,r.left,r.right]}),direction:getComputedStyle(document.querySelector("#work")).direction}})())`));
  assert.equal(result.direction,"rtl");
  assert.ok(result.width<=391&&result.targets.every(([w,h,l,r])=>w>=44&&h>=44&&l>=-1&&r<=391),JSON.stringify({family,result}));
  const selector={buttons:".gc-split-action",composers:".gc-composer-family--note",search:".gc-search-family--scoped",menus:".gc-context-target",styles:".gc-family-material--lens",toolbars:".gc-family-toolbar--floating"}[family];
  await new Promise(r=>setTimeout(r,300));
  await browser.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"start",behavior:"instant"})');
  await new Promise(r=>setTimeout(r,250));
  const visible=JSON.parse(await browser.evaluate('JSON.stringify((()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {top:r.top,bottom:r.bottom}})())'));
  assert.ok(visible.top>=-1&&visible.top<844&&visible.bottom>0,JSON.stringify({family,visible}));
  if(family==="styles")assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".gc-family-material--lens")).backdropFilter'),"none");
  await browser.screenshot(join(directory,"gc-ui-families-rtl-"+family+".png"));
 }

}
