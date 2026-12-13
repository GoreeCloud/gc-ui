import assert from "node:assert/strict";
export async function verifyUiWeb({browser,base,directory,join}){
 for(const [width,dark] of [[1440,false],[390,true],[320,false]]){
  await browser.setViewport(width,900,{dark});
  await browser.navigate(base+"/");
  const result=await browser.evaluate(`(async()=>{
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const ready=await wait(()=>document.querySelectorAll(".inventory li").length===21);
   const change=(el,value)=>{const set=Object.getOwnPropertyDescriptor(el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value").set;set.call(el,value);el.dispatchEvent(new Event(el instanceof HTMLSelectElement?"change":"input",{bubbles:true}));};
   const selects=()=>[...document.querySelectorAll("select")];
   change(selects()[0],"${dark?"dark":"light"}");change(selects()[1],"review-required");
   const filtered=await wait(()=>document.querySelectorAll(".inventory li").length===8);
   change(document.querySelector('input[type=search]'),"gc-ui");const searched=await wait(()=>document.querySelectorAll(".inventory li").length===1);
   const initial={ready,filtered,searched,theme:document.documentElement.dataset.gcTheme,fit:document.documentElement.scrollWidth<=innerWidth};
   const nav=document.querySelectorAll("nav button");nav[1].click();const comparison=await wait(()=>document.querySelector("h1").textContent==="Optical comparison");
   const upload=(content,name)=>{const t=new DataTransfer();t.items.add(new File([content],name));const f=document.querySelector('input[type=file]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));};
   upload('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#2468ab"/></svg>',"local.svg");
   const loaded=await wait(()=>document.querySelector(".slot .hash")?.textContent.length===64&&document.querySelector(".slot .art img").naturalWidth>0);
   upload("invalid","invalid.svg");const invalid=await wait(()=>[...document.querySelectorAll('[role=status]')].some(x=>x.textContent==="Invalid SVG document."));
   const retained=document.querySelector(".slot .art img").alt==="local.svg";
   change(selects()[2],"ink");change(selects()[3],"silhouette");change(selects()[4],"circle");
   const modes=await wait(()=>document.querySelector(".compare").dataset.mode==="silhouette"&&document.querySelector(".compare").dataset.mask==="circle");
   const comparisonFit=document.documentElement.scrollWidth<=innerWidth;
   document.querySelector(".comparison-controls button").click();const reset=await wait(()=>document.querySelector(".slot .art img").alt==="Approved GC UI symbol");
   nav[2].click();const tokens=await wait(()=>document.querySelector("h1").textContent==="Design tokens"&&document.querySelectorAll(".token-list li").length===8);
   const tokenFit=document.documentElement.scrollWidth<=innerWidth;nav[0].click();
   await wait(()=>document.querySelector("h1").textContent==="Identity inventory");
   document.activeElement.blur();window.scrollTo(0,0);
   return {initial,comparison,loaded,invalid,retained,modes,comparisonFit,reset,tokens,tokenFit};
  })()`);
  assert.deepEqual(result.initial,{ready:true,filtered:true,searched:true,theme:dark?"dark":"light",fit:true});
  for(const key of ["comparison","loaded","invalid","retained","modes","comparisonFit","reset","tokens","tokenFit"])assert.equal(result[key],true,key);
  await browser.screenshot(join(directory,"gc-ui-web-inventory-"+width+".png"));
  await browser.evaluate('document.querySelectorAll("nav button")[1].click()');
  await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await browser.evaluate('document.activeElement.blur();window.scrollTo(0,0)');
  await browser.screenshot(join(directory,"gc-ui-web-comparison-"+width+".png"));
  const foundry=await browser.evaluate(`(async()=>{
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const nav=[...document.querySelectorAll("nav button")];nav.find(b=>b.getAttribute("aria-label")==="Identity Foundry").click();
   const ready=await wait(()=>document.querySelector("h1").textContent==="Identity Foundry");
   const root=document.querySelector(".foundry"),btn=t=>[...root.querySelectorAll("button")].find(b=>b.textContent===t),count=()=>root.querySelectorAll(".foundry-layer").length;
   const initial=count()===2;btn("+ Circle").click();const added=await wait(()=>count()===3);btn("Undo").click();const undone=await wait(()=>count()===2);btn("Redo").click();const redone=await wait(()=>count()===3);
   btn("Duplicate").click();const duplicated=await wait(()=>count()===4);btn("Lower").click();await new Promise(r=>requestAnimationFrame(r));btn("Delete").click();const removed=await wait(()=>count()===3);
   btn("Center layer").click();const fit=document.documentElement.scrollWidth<=innerWidth;
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",png=null;
   URL.createObjectURL=function(b){if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);if(b.type==="image/png")void b.arrayBuffer().then(a=>png=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("Export SVG").click();const svgOK=await wait(()=>svg.includes('viewBox="0 0 100 100"')&&svg.includes('fill-rule="evenodd"'));
   btn("Export PNG").click();const pngOK=await wait(()=>png?.length>24);const pngDims=pngOK&&new DataView(png.buffer).getUint32(16)===256&&new DataView(png.buffer).getUint32(20)===256;
   const bitmap=await createImageBitmap(new Blob([png],{type:"image/png"}));const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0);const transparent=ctx.getImageData(0,0,1,1).data[3]===0;bitmap.close();
   root.querySelector(".foundry-jump").click();const jump=document.activeElement.id==="foundry-layers-title";
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   document.activeElement.blur();window.scrollTo(0,0);
   return {ready,initial,added,undone,redone,duplicated,removed,fit,svgOK,pngOK,pngDims,transparent,jump,guideFree:!svg.includes("stroke")};
  })()`);
  for(const [key,value] of Object.entries(foundry))assert.equal(value,true,key);
  await browser.screenshot(join(directory,"gc-ui-web-foundry-"+width+".png"));
  await browser.evaluate('document.querySelector(".foundry-inspector").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-web-foundry-inspector-"+width+".png"));
  console.log("React workspace Chromium "+width+": inventory, local files, modes, reset, tokens and fit passed");
 }
}
