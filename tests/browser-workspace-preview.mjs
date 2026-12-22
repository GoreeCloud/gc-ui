import {verifyAdaptivePaneLifecycle} from "./browser-adaptive-pane-lifecycle.mjs";
import assert from "node:assert/strict";
export async function verifyWorkspacePreview({browser,base,directory,join}){
 for(const [w,h,theme,forcedColors,rtl] of [[1440,900,"light",false,false],[390,844,"dark",false,false],[320,760,"light",true,false],[390,844,"dark",false,true]]){
  await browser.setViewport(w,h,{dark:theme==="dark",forcedColors,reducedMotion:true});
  await browser.navigate(base+"/lab/workspace-preview.html?view=files&theme="+theme);
  assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.workspaceReady)return true;await new Promise(r=>setTimeout(r,50))}return false})()`),true);
  if(rtl)await browser.evaluate('document.documentElement.dir="rtl";document.documentElement.style.fontSize="200%";document.documentElement.dataset.gcTransparency="reduce"');
  await new Promise(r=>setTimeout(r,300));
  const state=JSON.parse(await browser.evaluate(`JSON.stringify({width:document.documentElement.scrollWidth,nav:document.querySelectorAll("nav").length,active:document.querySelector('[aria-current="page"]').textContent,rows:document.querySelectorAll(".atlas-row").length,targets:[...document.querySelectorAll("button,a")].filter(b=>b.getBoundingClientRect().width>0).map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height,r.left,r.right]})})`));
  assert.ok(state.width<=w+1&&state.nav===1&&state.active==="Files"&&state.rows===3&&state.targets.every(([x,y,l,r])=>x>=44&&y>=44&&l>=-1&&r<=w+1),JSON.stringify({w,rtl,state}));
  if(w===390&&!rtl){
   const head=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const a=document.querySelector(".atlas-brand").getBoundingClientRect(),b=document.querySelector("#appearance").getBoundingClientRect(),h=document.querySelector("h1");return {client:document.documentElement.clientWidth,brandRight:a.right,brandBottom:a.bottom,actionLeft:b.left,actionTop:b.top,actionWidth:b.width,titleLines:h.getBoundingClientRect().height/parseFloat(getComputedStyle(h).lineHeight)}})())`));
   assert.ok(head.actionTop<head.brandBottom&&head.actionLeft>=head.brandRight-1&&head.titleLines<1.5,"phone header must keep its title on one line beside the action "+JSON.stringify(head));
  }
  await browser.screenshot(join(directory,"gc-ui-workspace-"+(rtl?"rtl":w)+".png"));
  await browser.evaluate('document.querySelector("[data-density=comfortable]").focus()');
  await browser.pressFamilyKey(rtl?"ArrowLeft":"ArrowRight");
  assert.equal(await browser.evaluate('document.querySelector("#documents").dataset.density==="compact"&&document.querySelector("[data-density=compact]").getAttribute("aria-pressed")==="true"'),true);
  await browser.pressFamilyKey(rtl?"ArrowRight":"ArrowLeft");
  assert.equal(await browser.evaluate('document.querySelector("#documents").dataset.density'),"comfortable");
  assert.equal(await browser.evaluate(`(()=>{const q=document.querySelector("#query");q.value="design";q.dispatchEvent(new Event("input"));document.querySelector(".atlas-row").click();return document.querySelector("#document-name").textContent==="Design reference"&&document.querySelectorAll(".atlas-row").length===1})()`),true);
  if(w<=760){
   assert.equal(await browser.evaluate('document.activeElement.id'),"document-name");
   assert.equal(await browser.evaluate('document.querySelector(".atlas-library").hidden&&!document.querySelector(".atlas-inspector").hidden'),true);
   await browser.pressFamilyKey("Escape");
   assert.equal(await browser.evaluate('document.activeElement.dataset.id==="design"&&document.querySelector(".atlas-inspector").hidden'),true);
   await browser.evaluate('document.querySelector("[data-id=design]").click()');
   await browser.evaluate('document.querySelector("#back-results").click()');
   assert.equal(await browser.evaluate('document.activeElement.dataset.id'),"design");
   assert.equal(await browser.evaluate('!document.querySelector(".atlas-library").hidden&&document.querySelector(".atlas-inspector").hidden'),true);
   await browser.evaluate('document.querySelector("[data-id=design]").click()');
  }
  assert.equal(await browser.evaluate(`(()=>{const t=document.querySelector("#draft");t.value="Local sample note";t.dispatchEvent(new Event("input"));t.form.requestSubmit();return document.querySelector("#saved-note").textContent.includes("Local sample note")})()`),true);
  assert.equal(await browser.evaluate(`(()=>{const t=document.querySelector("#draft");t.value="Unsaved note";t.dispatchEvent(new Event("input"));const before=document.documentElement.dataset.gcTheme;document.querySelector("#appearance").click();const retained=t.value==="Unsaved note"&&document.querySelector("#saved-note").textContent.includes("Local sample note")&&document.querySelector("#saved-note").textContent.includes("Unsaved changes")&&document.documentElement.dataset.gcTheme!==before;document.querySelector("#appearance").click();return retained&&document.documentElement.dataset.gcTheme===before})()`),true);
  await browser.evaluate('document.querySelector("#draft").value="Local sample note";document.querySelector("#draft").dispatchEvent(new Event("input"))');
  await browser.evaluate('document.querySelector("#actions").scrollIntoView({block:"center",behavior:"instant"})');
  await new Promise(r=>setTimeout(r,200));
  assert.equal(await browser.evaluate(`(()=>{document.querySelector("#actions").click();return document.querySelector("#document-menu").matches(":popover-open")})()`),true);
  await browser.pressFamilyKey("Enter");
  assert.equal(await browser.evaluate('document.querySelectorAll(".atlas-row").length===0&&!document.querySelector("#undo").hidden&&document.activeElement===document.querySelector("#undo")'),true);
  assert.equal(await browser.evaluate('!document.querySelector("#empty-results").hidden&&document.querySelector("#empty-results").textContent.includes("No matching documents")'),true);
  if(!rtl&&w===390)await browser.screenshot(join(directory,"gc-ui-workspace-empty-390.png"));
  assert.equal(await browser.evaluate(`(()=>{document.querySelector("#undo").click();return document.querySelectorAll(".atlas-row").length===1&&document.querySelector("#saved-note").textContent.includes("Local sample note")})()`),true);
  await browser.evaluate('document.querySelector("[data-id=design]").click()');
  await browser.evaluate('document.querySelector("#note").scrollIntoView({block:"center",behavior:"instant"})');
  await new Promise(r=>setTimeout(r,150));
  await browser.screenshot(join(directory,"gc-ui-workspace-selected-"+(rtl?"rtl":w)+".png"));
  await browser.evaluate('document.querySelector("nav a[href*=archive]").click()');
  let ok=false;for(let i=0;i<60&&!ok;i++){try{ok=await browser.evaluate('document.body.dataset.workspaceReady==="true"&&document.querySelector("#destination").textContent==="Archive"')}catch{}if(!ok)await new Promise(r=>setTimeout(r,100))}
  assert.equal(ok,true);assert.equal(await browser.evaluate('document.querySelectorAll(".atlas-row").length'),1);
  await browser.evaluate('document.querySelector("nav a[data-view=files]").click()');
  assert.equal(await browser.evaluate(`(()=>{document.querySelector('[data-id="design"]').click();return document.querySelector("#saved-note").textContent.includes("Local sample note")})()`),true);
  await browser.evaluate('document.querySelector("#actions").scrollIntoView({block:"center",behavior:"instant"})');
  await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
  await browser.evaluate('document.querySelector("#actions").click()');
  assert.equal(await browser.evaluate('document.querySelector("#document-menu").matches(":popover-open")&&document.activeElement.dataset.action==="archive"'),true);
  await browser.pressFamilyKey("Enter");
  assert.equal(await browser.evaluate('document.querySelector("[data-id=design]")===null&&document.activeElement.id==="undo"'),true);
  await browser.evaluate('document.querySelector("nav a[data-view=archive]").click()');
  assert.equal(await browser.evaluate('document.querySelectorAll(".atlas-row").length===2&&!!document.querySelector("[data-id=design]")'),true);
  await browser.evaluate('history.back()');
  let back=false;for(let i=0;i<60&&!back;i++){back=await browser.evaluate('document.querySelector("#destination").textContent==="Files"');if(!back)await new Promise(r=>setTimeout(r,100))}
  assert.equal(back,true);assert.equal(await browser.evaluate('document.querySelector("[data-id=design]")===null'),true);
  await browser.evaluate('history.forward()');
  let forward=false;for(let i=0;i<60&&!forward;i++){forward=await browser.evaluate('document.querySelector("#destination").textContent==="Archive"');if(!forward)await new Promise(r=>setTimeout(r,100))}
  assert.equal(forward,true);
  await browser.evaluate('document.querySelector("[data-id=design]").click();document.querySelector("#actions").scrollIntoView({block:"center",behavior:"instant"})');
  await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
  await browser.evaluate('document.querySelector("#actions").click()');
  assert.equal(await browser.evaluate('document.activeElement.dataset.action'),"restore");
  await browser.pressFamilyKey("Enter");
  assert.equal(await browser.evaluate('document.querySelector("[data-id=design]")===null&&document.activeElement.id==="undo"'),true);
  await browser.evaluate('document.querySelector("nav a[data-view=files]").click();document.querySelector("[data-id=design]").click()');
  assert.equal(await browser.evaluate('document.querySelector("#saved-note").textContent.includes("Local sample note")'),true);
 }
 await browser.setViewport(1440,900);
 await browser.navigate(base+"/lab/workspace-preview.html?view=files&theme=light");
 await browser.evaluate('document.querySelector("[data-id=design]").click();document.querySelector("#draft").focus()');
 await browser.setViewport(760,900);
 await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
 assert.equal(await browser.evaluate('document.querySelector(".atlas-library").hidden&&document.activeElement.id==="draft"'),true);
 await browser.evaluate('document.querySelector("#back-results").focus()');
 await browser.setViewport(761,900);
 await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
 assert.equal(await browser.evaluate('!document.querySelector(".atlas-library").hidden&&document.activeElement.id==="document-name"'),true);
 await browser.evaluate('document.querySelector("[data-id=design]").focus()');
 await browser.setViewport(760,900);
 await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
 assert.equal(await browser.evaluate('document.querySelector(".atlas-inspector").hidden&&document.activeElement.dataset.id==="design"'),true);
 await browser.pressFamilyKey("Enter");
 assert.equal(await browser.evaluate('document.activeElement.id==="document-name"&&document.querySelector(".atlas-library").hidden'),true);
 await browser.evaluate('document.querySelector("#actions").click()');
 await browser.pressFamilyKey("Escape");
 assert.equal(await browser.evaluate('!document.querySelector("#document-menu").matches(":popover-open")&&!document.querySelector(".atlas-inspector").hidden'),true);
 await browser.pressFamilyKey("Escape");
 assert.equal(await browser.evaluate('document.querySelector(".atlas-inspector").hidden&&document.activeElement.dataset.id==="design"'),true);
 await browser.evaluate('document.querySelector("nav a[data-view=recent]").click();document.querySelector("[data-id=design]").click();document.querySelector("#draft").focus();history.back()');
 let historyReady=false;for(let i=0;i<60&&!historyReady;i++){historyReady=await browser.evaluate('document.querySelector("#destination").textContent==="Files"');if(!historyReady)await new Promise(r=>setTimeout(r,100))}
 assert.equal(historyReady,true);
 assert.equal(await browser.evaluate('document.querySelector(".atlas-inspector").hidden&&document.activeElement.id==="query"'),true);
 console.log("Adaptive pane: reciprocal resize, keyboard entry, nested menu Escape and focus recovery passed");
 await verifyAdaptivePaneLifecycle({browser});
}
