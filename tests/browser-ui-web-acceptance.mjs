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
  console.log("React workspace Chromium "+width+": inventory, local files, modes, reset, tokens and fit passed");
 }
}
