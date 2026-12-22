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
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",png=null,project="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>project=t);if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);if(b.type==="image/png")void b.arrayBuffer().then(a=>png=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("+ Hexagon").click();const addedHex=await wait(()=>count()===4);
   btn("Rotate 45°").click();const rotated=await wait(()=>root.querySelector(".foundry-stage polygon")?.getAttribute("transform")?.startsWith("rotate(45"));
   btn("Save project").click();const saved=await wait(()=>project.includes("goreecloud-identity-project"));
   const decoded=JSON.parse(project),projectOK=decoded.layers.length===4&&decoded.layers.at(-1).angle===45&&decoded.version===1;
   const uploadProject=content=>{const t=new DataTransfer();t.items.add(new File([content],"candidate.gcidentity.json",{type:"application/json"}));const f=root.querySelector('input[aria-label="Open editable project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));};
   uploadProject('{"version":99}');const invalidProject=await wait(()=>root.querySelector('[role=status]').textContent.startsWith("Project not opened:"))&&count()===4;
   btn("Clear").click();const clearedProject=await wait(()=>count()===0);uploadProject(project);
   const reopened=await wait(()=>count()===4&&root.querySelector('[role=status]').textContent.startsWith("Project opened."));
   btn("Undo").click();const importUndo=await wait(()=>count()===0);btn("Redo").click();const importRedo=await wait(()=>count()===4);
   btn("Export SVG").click();const svgOK=await wait(()=>svg.includes('viewBox="0 0 100 100"')&&svg.includes('fill-rule="evenodd"'));
   btn("Export PNG").click();const pngOK=await wait(()=>png?.length>24);const pngDims=pngOK&&new DataView(png.buffer).getUint32(16)===256&&new DataView(png.buffer).getUint32(20)===256;
   const bitmap=await createImageBitmap(new Blob([png],{type:"image/png"}));const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0);const transparent=ctx.getImageData(0,0,1,1).data[3]===0;bitmap.close();
   root.querySelector(".foundry-jump").click();const jump=document.activeElement.id==="foundry-layers-title";
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   document.activeElement.blur();window.scrollTo(0,0);
   return {ready,initial,added,undone,redone,duplicated,removed,fit,svgOK,pngOK,pngDims,transparent,jump,addedHex,rotated,saved,projectOK,invalidProject,clearedProject,reopened,importUndo,importRedo,guideFree:!svg.includes("stroke")};
  })()`);
  for(const [key,value] of Object.entries(foundry))assert.equal(value,true,key);
  const pointer=await browser.evaluate(`(async()=>{
    const root=document.querySelector(".foundry"),surface=root.querySelector(".foundry-edit-surface");
    surface.scrollIntoView({block:"center"});
    await new Promise(r=>requestAnimationFrame(r));
    const m=surface.getScreenCTM(),p=new DOMPoint(50,50).matrixTransform(m),q=new DOMPoint(62,55).matrixTransform(m);
    return {x:p.x,y:p.y,toX:q.x,toY:q.y};
  })()`);
  await browser.pointer("mousePressed",pointer.x,pointer.y);
  await browser.pointer("mouseMoved",pointer.toX,pointer.toY);
  await browser.pointer("mouseReleased",pointer.toX,pointer.toY);
  const movement=await browser.evaluate(`(async()=>{
    const root=document.querySelector(".foundry"),surface=root.querySelector(".foundry-edit-surface"),btn=t=>[...root.querySelectorAll("button")].find(b=>b.textContent===t);
    const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
    const coord=()=>[...root.querySelectorAll(".geometry-fields input")].slice(0,2).map(e=>Number(e.value));
    const moved=await wait(()=>coord()[0]===62&&coord()[1]===55);
    btn("Undo").click();const undone=await wait(()=>coord()[0]===50&&coord()[1]===50);
    btn("Redo").click();const redone=await wait(()=>coord()[0]===62&&coord()[1]===55);
    surface.focus();surface.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true,shiftKey:true}));const keyboard=await wait(()=>coord()[0]===57);
    btn("Left").click();const left=await wait(()=>coord()[0]===18);
    btn("Center X").click();await wait(()=>coord()[0]===50);btn("Center Y").click();const centered=await wait(()=>coord()[0]===50&&coord()[1]===50);
    return {moved,undone,redone,keyboard,left,centered};
  })()`);
  for(const [key,value] of Object.entries(movement))assert.equal(value,true,key);
  const points=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),s=r.querySelector(".foundry-edit-surface");
   [...r.querySelectorAll("label")].find(l=>l.textContent.includes("Snap 5u")).querySelector("input").click();
   s.scrollIntoView({block:"center"});await new Promise(r=>requestAnimationFrame(r));
   const m=s.getScreenCTM(),p=(x,y)=>{const q=new DOMPoint(x,y).matrixTransform(m);return [q.x,q.y];};
   return {from:p(50,50),to:p(57,53),snapped:p(55,55),cancel:p(65,60)};
  })()`);
  await browser.pointer("mousePressed",...points.from);
  await browser.pointer("mouseMoved",...points.to);
  await browser.pointer("mouseReleased",...points.to);
  const snapResult=await browser.evaluate(`(async()=>{const r=document.querySelector(".foundry"),coord=()=>[...r.querySelectorAll(".geometry-fields input")].slice(0,2).map(e=>Number(e.value));for(let i=0;i<40;i++){if(coord().join(",")==="55,55")return true;await new Promise(r=>setTimeout(r,40));}return false;})()`);
  assert.equal(snapResult,true,"snap");
  await browser.pointer("mousePressed",...points.snapped);
  await browser.pointer("mouseMoved",...points.cancel);
  await browser.evaluate('document.querySelector(".foundry-edit-surface").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
  await browser.pointer("mouseReleased",...points.cancel);
  const canceled=await browser.evaluate(`(async()=>{const r=document.querySelector(".foundry"),coord=()=>[...r.querySelectorAll(".geometry-fields input")].slice(0,2).map(e=>Number(e.value));for(let i=0;i<40;i++){if(coord().join(",")==="55,55")return true;await new Promise(r=>setTimeout(r,40));}return false;})()`);
  assert.equal(canceled,true,"cancel");
  const curves=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),btn=t=>[...root.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   btn("Clear").click();await wait(()=>root.querySelectorAll(".foundry-layer").length===0);
   btn("+ Bézier curve").click();const added=await wait(()=>root.querySelector(".foundry-detail")?.textContent.includes("Curve tension"));
   const path=()=>root.querySelector(".foundry-stage svg>path")?.getAttribute("d");
   const original=path();
   const slider=root.querySelector(".foundry-detail input");
   const change=value=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(slider,String(value));slider.dispatchEvent(new Event("input",{bubbles:true}));slider.dispatchEvent(new Event("change",{bubbles:true}));};
   change(85);const changed=await wait(()=>path()!==original&&root.querySelector(".foundry-detail-readout").textContent==="85%");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let project="",svg="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>project=t);if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("Save project").click();const saved=await wait(()=>project.includes("goreecloud-identity-project"));
   const v2=saved&&JSON.parse(project).version===2&&JSON.parse(project).layers[0].detail===85;
   btn("Export SVG").click();const exported=await wait(()=>svg.includes(" C ")&&svg.includes(" Z"));
   btn("Reset shape detail").click();const reset=await wait(()=>path()===original);
   const t=new DataTransfer();t.items.add(new File([project],"curve.gcidentity.json",{type:"application/json"}));const f=root.querySelector('input[aria-label="Open editable project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const reopened=await wait(()=>root.querySelector(".foundry-detail-readout")?.textContent==="85%");
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   return {added,changed,v2,exported,reset,reopened,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(curves))assert.equal(value,true,key);
  const openings=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),btn=t=>[...root.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const count=()=>root.querySelectorAll(".foundry-layer").length;
   const opening=()=>root.querySelector(".foundry-opening");
   const compound=()=>root.querySelector(".foundry-stage svg>path")?.getAttribute("fill-rule")==="evenodd";
   opening().open=true;btn("Add centered opening").click();
   const centered=await wait(compound);
   btn("Remove opening").click();const removed=await wait(()=>!compound());
   btn("+ Circle").click();await wait(()=>count()===2);
   const change=(input,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,String(v));input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));};
   change(root.querySelectorAll(".geometry-fields input")[2],12);
   await wait(()=>Number(root.querySelectorAll(".geometry-fields input")[2].value)===12);
   change(root.querySelectorAll(".geometry-fields input")[0],53);
   await wait(()=>Number(root.querySelectorAll(".geometry-fields input")[0].value)===53);
   [...root.querySelectorAll(".foundry-layer")].find(b=>b.textContent.includes("Bézier curve")).click();
   await wait(()=>root.querySelector(".foundry-detail")?.textContent.includes("Curve tension"));
   opening().open=true;btn("Subtract circle above").click();
   const subtracted=await wait(()=>count()===1&&compound());
   btn("Undo").click();const undo=await wait(()=>count()===2&&!compound());
   btn("Redo").click();const redo=await wait(()=>count()===1&&compound());
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let project="",svg="",png=null;
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>project=t);if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);if(b.type==="image/png")void b.arrayBuffer().then(a=>png=a);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("Save project").click();await wait(()=>project.includes("cutout"));
   const decoded=JSON.parse(project),v3=decoded.version===3&&decoded.layers.length===1&&decoded.layers[0].cutout.x>0;
   btn("Export SVG").click();const vector=await wait(()=>svg.includes('fill-rule="evenodd"')&&!svg.includes("mask"));
   btn("Export PNG").click();const pngOK=await wait(()=>png!==null);
   const bitmap=await createImageBitmap(new Blob([png],{type:"image/png"}));const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0);bitmap.close();
   const alpha=(x,y)=>ctx.getImageData(Math.round(x*2.56),Math.round(y*2.56),1,1).data[3];
   const transparent=pngOK&&alpha(53,50)===0&&alpha(50,40)===255;
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   const t=new DataTransfer();t.items.add(new File([project],"opening.gcidentity.json",{type:"application/json"}));const f=root.querySelector('input[aria-label="Open editable project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const reopened=await wait(()=>root.querySelector(".foundry-opening summary")?.textContent.includes("active")&&compound());
   opening().open=true;
   const before=root.querySelector(".foundry-stage svg>path").getAttribute("d");
   change(opening().querySelector("input[type=range]"),20);
   const resized=await wait(()=>root.querySelector(".foundry-stage svg>path").getAttribute("d")!==before);
   btn("Center opening").click();const recentered=await wait(()=>root.querySelector(".foundry-stage svg>path").getAttribute("d").split(" Z ")[1]?.startsWith("M46.4 50"));
   return {centered,removed,subtracted,undo,redo,v3,vector,transparent,reopened,resized,recentered,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(openings))assert.equal(value,true,"opening "+key);
  const groupSetup=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),surface=r.querySelector(".foundry-edit-surface"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const layers=[{id:101,kind:"circle",x:20,y:45,size:12,color:"#3559d5",angle:0},{id:102,kind:"circle",x:40,y:45,size:20,color:"#008779",angle:0},{id:103,kind:"circle",x:75,y:45,size:16,color:"#cd6345",angle:0}];
   const project=JSON.stringify({format:"goreecloud-identity-project",version:1,artboard:100,layers});
   const t=new DataTransfer();t.items.add(new File([project],"selection.gcidentity.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open editable project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const imported=await wait(()=>r.querySelectorAll(".foundry-layer").length===3);
   r.querySelector(".foundry-selection input").click();await wait(()=>!!btn("Select all"));
   const layerButtons=[...r.querySelectorAll(".foundry-layer")];
   layerButtons[1].click();const toggled=await wait(()=>r.querySelectorAll('.foundry-layer[aria-pressed="true"]').length===2);
   btn("Select all").click();const selected=await wait(()=>r.querySelectorAll('.foundry-layer[aria-pressed="true"]').length===3);
   btn("Horizontal").click();
   const circles=()=>[...surface.querySelectorAll(":scope>circle")].map(el=>[Number(el.getAttribute("cx")),Number(el.getAttribute("cy"))]);
   const distributed=await wait(()=>circles()[1]?.[0]===46.5);
   surface.scrollIntoView({block:"center"});await new Promise(resolve=>requestAnimationFrame(resolve));
   const m=surface.getScreenCTM(),point=(x,y)=>{const p=new DOMPoint(x,y).matrixTransform(m);return [p.x,p.y]};
   return {imported,toggled,selected,distributed,from:point(20,45),to:point(25,50)};
  })()`);
  for(const key of ["imported","toggled","selected","distributed"])assert.equal(groupSetup[key],true,"group "+key);
  await browser.pointer("mousePressed",...groupSetup.from);
  await browser.pointer("mouseMoved",...groupSetup.to);
  await browser.pointer("mouseReleased",...groupSetup.to);
  const group=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),surface=r.querySelector(".foundry-edit-surface"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const coords=()=>[...surface.querySelectorAll(":scope>circle")].map(el=>[Number(el.getAttribute("cx")),Number(el.getAttribute("cy"))]);
   const at=(x,y)=>JSON.stringify(coords())===JSON.stringify([[x,y],[x+26.5,y],[x+55,y]]);
   const moved=await wait(()=>at(25,50));
   btn("Undo").click();const undone=await wait(()=>at(20,45));btn("Redo").click();const redone=await wait(()=>at(25,50));
   surface.focus();surface.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true,shiftKey:true}));const nudged=await wait(()=>at(20,50));
   btn("Left").click();const aligned=await wait(()=>at(6,50));
   const color=r.querySelector(".foundry-group input[type=color]");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(color,"#123456");color.dispatchEvent(new Event("input",{bubbles:true}));color.dispatchEvent(new Event("change",{bubbles:true}));
   const filled=await wait(()=>[...surface.querySelectorAll(":scope>circle")].every(el=>el.getAttribute("fill")==="#123456"));
   btn("Undo").click();await wait(()=>surface.querySelector(":scope>circle").getAttribute("fill")==="#3559d5");
   btn("Delete selected").click();const deleted=await wait(()=>r.querySelectorAll(".foundry-layer").length===0);
   btn("Undo").click();const restored=await wait(()=>r.querySelectorAll(".foundry-layer").length===3);
   btn("Select all").click();await wait(()=>r.querySelectorAll('.foundry-layer[aria-pressed="true"]').length===3);
   return {moved,undone,redone,nudged,aligned,filled,deleted,restored,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(group))assert.equal(value,true,"group "+key);
  const transform=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),surface=r.querySelector(".foundry-edit-surface"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const geometry=()=>[...surface.querySelectorAll(":scope>circle")].map(el=>[Number(el.getAttribute("cx")),Number(el.getAttribute("cy")),Number(el.getAttribute("r"))]);
   const original=JSON.stringify(geometry());
   btn("Rotate +90°").click();const rotated=await wait(()=>JSON.stringify(geometry())===JSON.stringify([[34.5,21.5,6],[34.5,48,10],[34.5,76.5,8]]));
   btn("Undo").click();const undone=await wait(()=>JSON.stringify(geometry())===original);
   const field=r.querySelector(".group-transform-fields input");
   const change=v=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,String(v));field.dispatchEvent(new Event("input",{bubbles:true}));field.dispatchEvent(new Event("change",{bubbles:true}));};
   change(10);await wait(()=>field.value==="10");btn("Apply transform").click();
   const rejected=await wait(()=>r.querySelector('[role=status]').textContent.includes("Transform would exceed"))&&JSON.stringify(geometry())===original;
   change(75);await wait(()=>field.value==="75");btn("Apply transform").click();
   const scaled=await wait(()=>geometry().map(a=>a[2]).join(",")==="4.5,7.5,6");
   btn("Undo").click();const scaleUndo=await wait(()=>JSON.stringify(geometry())===original);
   btn("Redo").click();const scaleRedo=await wait(()=>geometry().map(a=>a[2]).join(",")==="4.5,7.5,6");
   return {rotated,undone,rejected,scaled,scaleUndo,scaleRedo,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(transform))assert.equal(value,true,"transform "+key);
  const optics=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".identity-optics");
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   btn("Inspect artwork").click();
   const ready=await wait(()=>r.querySelectorAll("tbody tr").length===4);
   const values=[...r.querySelectorAll("tbody tr")].map(tr=>[...tr.cells].map(td=>td.textContent));
   const sizes=values.map(v=>v[0]).join(",")==="16px,24px,32px,64px";
   const measured=values.every(v=>parseFloat(v[1])>0&&parseFloat(v[1])<=100&&v[3]==="0");
   btn("Dark").click();const stale=await wait(()=>!r.querySelector("table")&&r.textContent.includes("Inspect again"));
   btn("Inspect artwork").click();const refreshed=await wait(()=>r.querySelectorAll("tbody tr").length===4);
   const dark=[...r.querySelectorAll("tbody tr")].map(tr=>tr.cells[2].textContent);
   const contrastChanged=dark.some((n,i)=>n!==values[i][2]);
   return {ready,sizes,measured,stale,refreshed,contrastChanged,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(optics))assert.equal(value,true,"optics "+key);
  await browser.evaluate('document.querySelector(".identity-optics").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-optics-"+width+".png"));
  const preview=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".identity-preview"),btn=()=>[...r.querySelectorAll("button")].find(b=>b.textContent==="Inspect fitted artwork");
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const select=(label,v)=>{const e=r.querySelector('select[aria-label="'+label+'"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(e,v);e.dispatchEvent(new Event("change",{bubbles:true}));};
   const ready=await wait(()=>[...r.querySelectorAll("img")].length===5&&[...r.querySelectorAll("img")].every(e=>e.complete&&e.naturalWidth>0));
   btn().click();const measured=await wait(()=>r.querySelectorAll("tbody tr").length===4);
   const coverage=[...r.querySelectorAll("tbody tr")].map(tr=>parseFloat(tr.cells[1].textContent));
   const loss=[...r.querySelectorAll("tbody tr")].map(tr=>parseFloat(tr.cells[3].textContent));
   select("Preview mask","squircle");const stale=await wait(()=>!r.querySelector("table")&&r.textContent.includes("Inspect again"));
   select("Preview platform","apple");await wait(()=>r.querySelector('select[aria-label="Preview mask"]').value==="rounded");
   btn().click();const apple=await wait(()=>r.querySelectorAll("tbody tr").length===4);
   select("Preview platform","windows");await wait(()=>r.querySelector('select[aria-label="Preview mask"]').value==="square");
   btn().click();const windows=await wait(()=>r.querySelectorAll("tbody tr").length===4);
   select("Preview platform","android");await wait(()=>r.querySelector('select[aria-label="Preview mask"]').value==="circle");
   btn().click();await wait(()=>r.querySelectorAll("tbody tr").length===4);
   return {ready,measured,coverage:coverage.every(n=>n>0&&n<=100),loss:loss.every(n=>n>=0&&n<=100),stale,apple,windows,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(preview))assert.equal(value,true,"preview "+key);
  await browser.evaluate('document.querySelector(".identity-preview").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-platform-preview-"+width+".png"));
  const refinement=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-refinement");
   const btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t),undo=[...root.querySelectorAll("button")].find(b=>b.textContent==="Undo");
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const art=()=>root.querySelector(".foundry-edit-surface").innerHTML,original=art();
   btn("Preview fit").click();const proposed=await wait(()=>r.querySelectorAll(".refinement-sample").length===2);
   const untouched=art()===original;
   btn("Apply refinement").click();const applied=await wait(()=>art()!==original&&btn("Apply refinement").disabled);
   undo.click();const undone=await wait(()=>art()===original);
   btn("Preview alpha centering").click();const centered=await wait(()=>r.querySelectorAll(".refinement-sample").length===2&&r.querySelector(".refinement-status").textContent.includes("Alpha center correction"));
   const nonDestructive=art()===original;
   btn("Discard proposal").click();const discarded=await wait(()=>btn("Apply refinement").disabled&&r.querySelectorAll(".refinement-sample").length===1);
   btn("Preview fit").click();await wait(()=>!btn("Apply refinement").disabled);
   const select=r.querySelector("select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(select,"88");select.dispatchEvent(new Event("change",{bubbles:true}));
   const stale=await wait(()=>btn("Apply refinement").disabled);
   btn("Preview fit").click();await wait(()=>r.querySelectorAll(".refinement-sample").length===2);
   return {proposed,untouched,applied,undone,centered,nonDestructive,discarded,stale,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(refinement))assert.equal(value,true,"refinement "+key);
  await browser.evaluate('document.querySelector(".identity-refinement").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-refinement-"+width+".png"));
  const typography=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-typography"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const ready=await wait(()=>r.querySelector("img")?.naturalWidth>0);
   const input=r.querySelector(".typography-name input");
   const change=(el,v)=>{Object.getOwnPropertyDescriptor((el.tagName==="SELECT"?HTMLSelectElement:HTMLInputElement).prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   const before=root.querySelector(".foundry-edit-surface").innerHTML;
   change(input,"North & Co.");await wait(()=>input.value==="North & Co.");
   change(r.querySelectorAll("select")[0],"regular");await wait(()=>r.querySelectorAll("select")[0].value==="regular");
   change(r.querySelectorAll("select")[1],"horizontal");await wait(()=>r.querySelectorAll("select")[1].value==="horizontal");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",project="";
   URL.createObjectURL=function(b){if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);if(b.type==="application/json")void b.text().then(t=>project=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("Export outlined SVG").click();const exported=await wait(()=>svg.includes("<path")&&svg.includes('translate(25 25)'));
   const portable=exported&&!/<text|font-family|href=|<image|<script/i.test(svg);
   btn("Save lettering project").click();const saved=await wait(()=>project.includes("goreecloud-wordmark-project"));
   const settings=saved&&JSON.parse(project).lettering.text==="North & Co."&&JSON.parse(project).lettering.layout==="horizontal";
   change(input,"Other");await wait(()=>input.value==="Other");
   const t=new DataTransfer();t.items.add(new File([project],"wordmark.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open lettering project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const reopened=await wait(()=>input.value==="North & Co.");
   change(input,"<>");const invalid=await wait(()=>btn("Export outlined SVG").disabled);
   change(input,"North & Co.");await wait(()=>!btn("Export outlined SVG").disabled);
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   await wait(()=>r.querySelector("img")?.naturalWidth>0);
   return {ready,exported,portable,settings,reopened,invalid,untouched:root.querySelector(".foundry-edit-surface").innerHTML===before,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(typography))assert.equal(value,true,"typography "+key);
  const spacing=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-typography"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const change=(el,v)=>{Object.getOwnPropertyDescriptor((el.tagName==="SELECT"?HTMLSelectElement:HTMLInputElement).prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   const original=root.querySelector(".foundry-edit-surface").innerHTML;
   r.querySelector(".typography-spacing").open=true;
   const gaps=r.querySelectorAll(".typography-pair-strip button");
   gaps[1].click();await wait(()=>gaps[1].getAttribute("aria-pressed")==="true");
   change(r.querySelector(".typography-spacing input"),"75");
   const adjusted=await wait(()=>r.querySelector(".typography-spacing output").textContent==="75‰");
   change(r.querySelectorAll("select")[1],"stacked");await wait(()=>r.querySelectorAll("select")[1].value==="stacked");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",project="";
   URL.createObjectURL=function(b){if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);if(b.type==="application/json")void b.text().then(t=>project=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this);};
   btn("Save lettering project").click();const saved=await wait(()=>project.includes("pairSpacing"));
   const persisted=saved&&JSON.parse(project).version===2&&JSON.parse(project).lettering.pairSpacing[1]===75&&JSON.parse(project).lettering.layout==="stacked";
   btn("Export outlined SVG").click();const exported=await wait(()=>svg.includes("<path")&&svg.includes('translate(25 25)'));
   btn("Reset gap").click();const reset=await wait(()=>r.querySelector(".typography-spacing output").textContent==="0‰");
   const t=new DataTransfer();t.items.add(new File([project],"wordmark.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open lettering project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const reopened=await wait(()=>r.querySelector(".typography-spacing summary").textContent.includes("1 adjusted"));
   r.querySelectorAll(".typography-pair-strip button")[1].click();const restored=await wait(()=>r.querySelector(".typography-spacing output").textContent==="75‰");
   change(r.querySelector(".typography-name input"),"AVA");const textReset=await wait(()=>!r.querySelector(".typography-spacing summary").textContent.includes("adjusted"));
   change(r.querySelector(".typography-name input"),"North & Co.");await wait(()=>r.querySelector(".typography-name input").value==="North & Co.");
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   return {adjusted,persisted,exported,reset,reopened,restored,textReset,untouched:root.querySelector(".foundry-edit-surface").innerHTML===original,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(spacing))assert.equal(value,true,"spacing "+key);

  await browser.evaluate('document.querySelector(".identity-typography").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-typography-"+width+".png"));
  const variants=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-variants"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<160;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const original=root.querySelector(".foundry-edit-surface").innerHTML;
   const layers=()=>r.querySelectorAll(".variant-fields select option").length;
   const change=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   btn("Copy master to micro").click();const copied=await wait(()=>layers()===3);
   btn("Remove micro layer").click();const removed=await wait(()=>layers()===2);
   btn("Undo micro").click();const undone=await wait(()=>layers()===3);
   btn("Redo micro").click();const redone=await wait(()=>layers()===2);
   const range=r.querySelector(".variant-fields input[type=range]");change(range,"40");const resized=await wait(()=>range.value==="40");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let project="",data=null,name="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>project=t);if(b.type==="application/zip")void b.arrayBuffer().then(a=>data=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn("Save micro project").click();const saved=await wait(()=>project.includes("goreecloud-identity-project"));
   const separate=saved&&JSON.parse(project).layers.length===2;
   btn("Replace micro from master").click();await wait(()=>layers()===3);
   const t=new DataTransfer();t.items.add(new File([project],"micro.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open micro project"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));
   const reopened=await wait(()=>layers()===2);
   btn("Export variant kit").click();const done=await wait(()=>data&&r.textContent.includes("Variant kit prepared"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   if(!done)return {done:false};
   const v=new DataView(data.buffer),dec=new TextDecoder(),files=new Map();let p=0;
   while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+n;files.set(dec.decode(data.slice(p+30,start)),data.slice(start,start+z));p=start+z;}
   const m=JSON.parse(dec.decode(files.get("manifest.json")));let routed=true,verified=true;
   for(const f of m.files){const bytes=files.get(f.name);const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");verified&&=hash===f.sha256&&bytes.length===f.bytes;}
   const pixels=async(blob,n)=>{const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();const c=document.createElement("canvas");c.width=c.height=n;const ctx=c.getContext("2d");ctx.drawImage(im,0,0,n,n);return ctx.getImageData(0,0,n,n).data;}finally{URL.revokeObjectURL(u);}};
   // SVG image decoding uses an explicit output viewport. Compare source rendering with every PNG.
   for(const n of m.pngSizes){
    const svg=dec.decode(files.get(n<=32?"identity-micro.svg":"identity.svg"));
    const expected=await pixels(new Blob([svg],{type:"image/svg+xml"}),n);
    const actual=await pixels(new Blob([files.get("png/icon-"+n+".png")],{type:"image/png"}),n);
    // Browser SVG decode routes can differ slightly at antialiased edges; compare alpha coverage.
    const sum=a=>{let s=0;for(let i=3;i<a.length;i+=4)s+=a[i];return s;};
    routed&&=Math.abs(sum(expected)-sum(actual))<=n*n*255*.015;
   }
   return {copied,removed,undone,redone,resized,separate,reopened,done,routed,verified,filename:name==="identity-variants-draft.zip",manifest:m.version===2&&files.size===15&&m.variants.microPngSizes.join(",")==="16,24,32",distinct:dec.decode(files.get("identity.svg"))!==dec.decode(files.get("identity-micro.svg")),untouched:root.querySelector(".foundry-edit-surface").innerHTML===original,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(variants))assert.equal(value,true,"variants "+key);
  await browser.evaluate('document.querySelector(".identity-variants").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-variants-"+width+".png"));
  const vault=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-vault"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<120;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const original=root.querySelector(".foundry-edit-surface").innerHTML;
   const lettering=()=>root.querySelector(".typography-name input").value;
   const microCount=()=>root.querySelectorAll(".variant-fields select option").length;
   const beforeText=lettering(),beforeMicro=microCount();
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let saved="",name="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>saved=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn("Save workspace").click();const exported=await wait(()=>saved.includes("goreecloud-identity-vault"));
   const d=JSON.parse(saved),complete=exported&&name==="identity-workspace.gcvault.json"&&d.master.layers.length===3&&d.micro.layers.length===beforeMicro&&d.lettering.lettering.text===beforeText;
   const open=(data)=>{const t=new DataTransfer();t.items.add(new File([JSON.stringify(data)],"vault.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open workspace"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));};
   open({...d,disposition:"approved"});const rejected=await wait(()=>r.textContent.includes("Unsupported vault format"));
   const unchanged=lettering()===beforeText&&microCount()===beforeMicro&&root.querySelector(".foundry-edit-surface").innerHTML===original;
   const replacement={...d,master:{...d.master,layers:[{id:1,kind:"circle",x:50,y:50,size:60,color:"#123456",angle:0}]},micro:null,lettering:{...d.lettering,lettering:{text:"Vault Test",weight:"bold",tracking:0,color:"#abcdef",layout:"wordmark"}},settings:{mono:true,androidBackground:"#abcdef",appleBackground:"#123456"}};
   open(replacement);const staged=await wait(()=>!!btn("Open validated workspace"));
   const stagedSafe=lettering()===beforeText&&microCount()===beforeMicro;
   btn("Cancel open").click();const cancelled=await wait(()=>!btn("Open validated workspace")&&lettering()===beforeText);
   open(replacement);await wait(()=>!!btn("Open validated workspace"));btn("Open validated workspace").click();
   const replaced=await wait(()=>lettering()==="Vault Test"&&microCount()===0&&root.querySelectorAll(".foundry-layer").length===1);
   saved="";btn("Save workspace").click();await wait(()=>saved.includes("Vault Test"));
   const opts=JSON.parse(saved).settings,settings=opts.mono===true&&opts.androidBackground==="#abcdef"&&opts.appleBackground==="#123456";
   btn("Recover previous workspace").click();
   const recovered=await wait(()=>lettering()===beforeText&&microCount()===beforeMicro&&root.querySelectorAll(".foundry-layer").length===3);
   saved="";btn("Save workspace").click();await wait(()=>saved.includes("goreecloud-identity-vault"));const restored=JSON.stringify(JSON.parse(saved))===JSON.stringify(d);
   open(replacement);await wait(()=>!!btn("Open validated workspace"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   return {complete,rejected,unchanged,staged,stagedSafe,cancelled,replaced,settings,recovered,restored,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(vault))assert.equal(value,true,"vault "+key);
  await browser.evaluate('document.querySelector(".identity-vault").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-vault-"+width+".png"));
  await browser.evaluate('[...document.querySelectorAll(".identity-vault button")].find(b=>b.textContent==="Cancel open").click()');
  const library=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-library"),vault=root.querySelector(".identity-vault"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t),vbtn=t=>[...vault.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<120;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const change=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   const key="goreecloud.identity.library.v1",original=root.querySelector(".foundry-edit-surface").innerHTML;
   await wait(()=>r.textContent.includes("Local library loaded"));
   localStorage.removeItem(key);btn("Refresh library").click();await wait(()=>r.querySelectorAll(".library-row").length===0);
   const name=r.querySelector(".library-add input");
   change(name,"First draft");await wait(()=>!btn("Save checkpoint").disabled);btn("Save checkpoint").click();const saved=await wait(()=>r.querySelectorAll(".library-row").length===1);
   change(name,"Second draft");await wait(()=>!btn("Save checkpoint").disabled);btn("Save checkpoint").click();const separate=await wait(()=>r.querySelectorAll(".library-row").length===2);
   const stored=JSON.parse(localStorage.getItem(key)),independent=stored.entries.length===2&&stored.entries.every(e=>e.workspace.disposition==="draft-not-approved");
   btn("Refresh library").click();await wait(()=>!r.querySelector(".library-entry"));const refreshed=r.querySelectorAll(".library-row").length===2;
   r.querySelector(".library-row").click();await wait(()=>r.querySelector(".library-entry"));
   change(r.querySelector(".library-entry input"),"Second renamed");btn("Rename draft").click();const renamed=await wait(()=>r.querySelector(".library-row-name").textContent==="Second renamed");
   btn("Stage saved draft").click();const staged=await wait(()=>!!vbtn("Open validated workspace")&&document.activeElement===vault.querySelector(".vault-pending"));vbtn("Cancel open").click();
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let backup="",filename="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>backup=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)filename=this.download;else return oldClick.call(this);};
   btn("Download library backup").click();const backed=await wait(()=>backup.includes("goreecloud-identity-library"));const backupName=filename==="identity-library-backup.gclibrary.json";
   btn("Remove draft").click();await wait(()=>!!btn("Cancel removal"));btn("Cancel removal").click();const cancelRemove=r.querySelectorAll(".library-row").length===2;
   btn("Remove draft").click();await wait(()=>!!btn("Confirm removal"));btn("Confirm removal").click();const removed=await wait(()=>r.querySelectorAll(".library-row").length===1);
   const open=data=>{const t=new DataTransfer();t.items.add(new File([data],"library.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Open library backup"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));};
   open(backup);const offered=await wait(()=>!!btn("Replace library"));const restoreSafe=r.querySelectorAll(".library-row").length===1;
   btn("Replace library").click();const restored=await wait(()=>r.querySelectorAll(".library-row").length===2);
   const exact=JSON.stringify(JSON.parse(localStorage.getItem(key)))===JSON.stringify(JSON.parse(backup));
   open('{"format":"bad"}');const rejected=await wait(()=>r.textContent.includes("Unsupported library"));
   const untouched=root.querySelector(".foundry-edit-surface").innerHTML===original;
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   btn("Refresh library").click();await wait(()=>r.textContent.includes("Local library loaded"));r.querySelector(".library-row").click();await wait(()=>!!btn("Download draft"));
   return {saved,separate,independent,refreshed,renamed,staged,backed,backupName,cancelRemove,removed,offered,restoreSafe,restored,exact,rejected,untouched,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(library))assert.equal(value,true,"library "+key);
  await browser.evaluate('document.querySelector(".identity-library").scrollIntoView({block:"center"})');
  await browser.screenshot(join(directory,"gc-ui-web-library-"+width+".png"));
  const governance=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-governance"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<120;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const change=(el,v)=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   const original=root.querySelector(".foundry-edit-surface").innerHTML;
   const fields=r.querySelectorAll(".review-meta input");
   change(fields[0],"synthetic-test");change(fields[1],"r1");change(fields[2],"Test fixture");
   const dimensions=[...r.querySelectorAll(".review-dimensions details")];
   dimensions[0].open=true;
   change(dimensions[0].querySelector("select"),"1");change(dimensions[0].querySelector("textarea"),"Synthetic test: correction required");
   const correction=await wait(()=>r.querySelector(".review-state").textContent==="Corrections required");
   change(dimensions[0].querySelector("select"),"2");const incomplete=await wait(()=>r.querySelector(".review-state").textContent==="Evidence incomplete");
   for(const d of dimensions){change(d.querySelector("select"),"2");change(d.querySelector("textarea"),"Synthetic test evidence, not a real brand review");}
   const ready=await wait(()=>r.querySelector(".review-state").textContent==="Ready for external review");
   btn("Prepare review record").click();const prepared=await wait(()=>!btn("Download review record").disabled&&r.querySelector(".review-hash").textContent.includes("SHA-256"));
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data="",name="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>data=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn("Download review record").click();const downloaded=await wait(()=>data.includes("goreecloud-identity-review"));
   const record=JSON.parse(data),draft=record.disposition==="draft-not-approved"&&record.rows.length===8&&name==="identity-review.gcreview.json";
   const open=value=>{const t=new DataTransfer();t.items.add(new File([JSON.stringify(value)],"review.json",{type:"application/json"}));const f=r.querySelector('input[aria-label="Verify review file"]');f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));};
   open(record);const verified=await wait(()=>r.textContent.includes("Matches workspace at verification"));
   open({...record,assetSha256:"0".repeat(64)});const rejected=await wait(()=>r.textContent.includes("Review hash or outcome does not match"));
   btn("Prepare review record").click();await wait(()=>!btn("Download review record").disabled);
   change(fields[1],"r2");const stale=await wait(()=>btn("Download review record").disabled);
   const lettering=root.querySelector(".typography-name input"),prior=lettering.value;
   change(lettering,"Changed source");const sourceStale=await wait(()=>btn("Prepare review record").disabled&&r.querySelector(".review-state").textContent.includes("Workspace changed"));
   change(lettering,prior);const sourceRestored=await wait(()=>!btn("Prepare review record").disabled);

   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   return {correction,incomplete,ready,prepared,downloaded,draft,verified,rejected,stale,sourceStale,sourceRestored,untouched:root.querySelector(".foundry-edit-surface").innerHTML===original,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(governance))assert.equal(value,true,"governance "+key);
  await browser.evaluate('document.querySelector(".identity-governance").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-web-governance-"+width+".png"));
  const roster=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".ecosystem-roster"),select=r.querySelector("select"),input=r.querySelector("input"),list=r.querySelector(".ecosystem-source-list");
   const wait=async f=>{for(let i=0;i<120;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const change=(el,v)=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));};
   const initial=list.querySelectorAll(":scope > div").length===26;
   change(input,"memos");const matched=await wait(()=>list.querySelectorAll(":scope > div").length===1&&list.textContent.includes("memos"));
   change(select,"platform");const excluded=await wait(()=>list.textContent.includes("No sources match"));
   change(input,"");change(select,"all");const all=await wait(()=>list.querySelectorAll(":scope > div").length===66);
   const detail=r.querySelector("details");detail.open=true;const suite=detail.querySelectorAll(".suite-reconciliation>div").length===29&&detail.textContent.includes("recreated source");
   detail.open=false;change(select,"application");await wait(()=>list.querySelectorAll(":scope > div").length===26);
   const priority=r.querySelector('select[aria-label="Identity review scope"]');
   change(priority,"review-now");const review=await wait(()=>list.querySelectorAll(":scope > div").length===7);
   change(priority,"client-gap");const gaps=await wait(()=>list.querySelectorAll(".client-identity-finding").length===2);
   change(priority,"approved-preserve");const preserved=await wait(()=>list.querySelectorAll(".client-identity-finding").length===3&&list.textContent.includes("Pulse Frame"));
   change(priority,"defer-client");const deferred=await wait(()=>list.querySelectorAll(":scope > div").length===17);
   change(priority,"hold");const held=await wait(()=>list.querySelectorAll(":scope > div").length===2);
   change(priority,"all");await wait(()=>list.querySelectorAll(":scope > div").length===26);
   const archived=!document.querySelector(".collection-legacy").open&&!document.querySelector(".identity-corrections").open;
   return {initial,matched,excluded,all,suite,review,gaps,preserved,deferred,held,archived,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(roster))assert.equal(value,true,"ecosystem roster "+key);
  await browser.evaluate('document.querySelector(".ecosystem-roster").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-ecosystem-roster-"+width+".png"));
  const currentStudies=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".current-client-studies"),p=r.querySelector(".correction-proofs"),btn=t=>[...r.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const loaded=await wait(()=>[...p.querySelectorAll("img")].every(i=>i.complete&&i.naturalWidth>0));
   const count=p.querySelectorAll(".correction-row").length===2, micro=()=>p.querySelectorAll('img[data-variant="micro"]').length;
   const routed=micro()===4;
   r.querySelector("input").click();const master=await wait(()=>micro()===0);
   r.querySelector("input").click();const restored=await wait(()=>micro()===4);
   btn("Mono").click();const mono=await wait(()=>p.dataset.appearance==="mono");
   btn("Reverse").click();const reverse=await wait(()=>p.dataset.appearance==="reverse");
   btn("Hide labels").click();const hidden=await wait(()=>p.dataset.labels==="false"&&!p.textContent.includes("Memos")&&!p.querySelector("button"));
   btn("Show labels").click();await wait(()=>p.dataset.labels==="true");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",name="";
   URL.createObjectURL=function(b){if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn("Master SVG").click();const exported=await wait(()=>svg.includes("<path"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   btn("Color").click();await wait(()=>p.dataset.appearance==="color");
   return {loaded,count,routed,master,restored,mono,reverse,hidden,exported,filename:name==="memos-draft.svg",fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(currentStudies))assert.equal(value,true,"current studies "+key);
  await browser.evaluate('document.querySelector(".current-client-studies").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-current-studies-"+width+".png"));
  if(width===1440)for(const mode of ["Mono","Reverse"]){
    await browser.evaluate(`(async()=>{const r=document.querySelector(".current-client-studies");[...r.querySelectorAll(".collection-controls button")].find(b=>b.textContent==="${mode}").click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
    await browser.screenshot(join(directory,"gc-ui-current-studies-"+mode.toLowerCase()+".png"));
  }
  const correctionStudies=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".identity-corrections");r.open=true;const proof=r.querySelector(".correction-proofs"),btn=t=>[...r.querySelectorAll(".collection-controls button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const decoded=()=>[...proof.querySelectorAll("img")].every(i=>i.complete&&i.naturalWidth>0);
   const loaded=await wait(decoded),count=proof.querySelectorAll(".correction-row").length===2;
   const micro=()=>proof.querySelectorAll('img[data-variant="micro"]').length;
   const routed=micro()===4;
   r.querySelector("input").click();const master=await wait(()=>micro()===0&&decoded());
   r.querySelector("input").click();const restored=await wait(()=>micro()===4&&decoded());
   btn("Mono").click();const mono=await wait(()=>proof.dataset.appearance==="mono");
   btn("Reverse").click();const reverse=await wait(()=>proof.dataset.appearance==="reverse");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let svg="",name="";
   URL.createObjectURL=function(b){if(b.type==="image/svg+xml")void b.text().then(t=>svg=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   r.querySelector(".correction-row .vault-actions button").click();const exported=await wait(()=>svg.includes("<path"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   btn("Color").click();await wait(()=>proof.dataset.appearance==="color");
   return {loaded,count,routed,master,restored,mono,reverse,exported,filename:name==="messenger-draft.svg",fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(correctionStudies))assert.equal(value,true,"correction studies "+key);
  await browser.evaluate('document.querySelector(".identity-corrections").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-correction-studies-"+width+".png"));
  if(width===1440){
   for(const mode of ["Mono","Reverse"]){
    await browser.evaluate(`(async()=>{const r=document.querySelector(".identity-corrections");[...r.querySelectorAll(".collection-controls button")].find(b=>b.textContent==="${mode}").click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
    await browser.screenshot(join(directory,"gc-ui-correction-studies-"+mode.toLowerCase()+".png"));
   }
  }

  const semantics=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".semantic-references"),proof=r.querySelector(".semantic-proof"),buttons=[...r.querySelectorAll(".collection-controls button")],category=r.querySelector("select");
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const choose=v=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(category,v);category.dispatchEvent(new Event("change",{bubbles:true}));};
   const decoded=()=>[...proof.querySelectorAll("img")].every(i=>i.complete&&i.naturalWidth>0);
   let subjects=0,allDecoded=true,allSizes=true;
   for(const [group,count] of [["productivity",4],["communication",4],["media",3],["system",4],["services",2]]){
    choose(group);const loaded=await wait(()=>proof.querySelectorAll(".semantic-row").length===count&&decoded());
    allDecoded&&=loaded;subjects+=proof.querySelectorAll(".semantic-row").length;
    allSizes&&=[...proof.querySelectorAll(".semantic-sizes")].every(e=>e.textContent==="16px24px32px48px");
   }
   buttons[1].click();const mono=await wait(()=>proof.dataset.appearance==="mono");
   buttons[2].click();const reverse=await wait(()=>proof.dataset.appearance==="reverse");
   const hide=r.querySelector(".semantic-toolbar button");hide.click();const hidden=await wait(()=>proof.dataset.unlabeled==="true"&&[...proof.querySelectorAll(".semantic-row strong")].every(e=>e.textContent.startsWith("Study ")));
   hide.click();await wait(()=>proof.dataset.unlabeled==="false");
   buttons[0].click();choose("productivity");await wait(()=>proof.dataset.appearance==="color"&&proof.querySelectorAll(".semantic-row").length===4&&decoded());
   const toggle=r.querySelector(".semantic-optical-toggle input");
   const countMicro=()=>proof.querySelectorAll('img[data-proof-role="micro"]').length;
   const routed=await wait(()=>countMicro()===4);
   toggle.click();const masterOnly=await wait(()=>countMicro()===0&&decoded());
   toggle.click();const restored=await wait(()=>countMicro()===4&&decoded());
   const queue=r.querySelector(".semantic-inventory");queue.open=true;
   const currentScope=queue.querySelectorAll(".semantic-queue>div").length===10;
   const qs=queue.querySelector("select");
   const filter=v=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(qs,v);qs.dispatchEvent(new Event("change",{bubbles:true}));};
   filter("held");const heldScope=await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===11);
   filter("all");await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===21);const all=queue.querySelectorAll(".semantic-queue>div").length;
   filter("source");const sourceQueue=await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===7);
   filter("missing");const missingQueue=await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===2&&["browser","goreeshield"].every(id=>queue.querySelector(".semantic-queue").textContent.includes(id)));
   filter("subject");const completeSubjects=await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===0);
   filter("inspected");const visualFindings=await wait(()=>queue.querySelectorAll(".semantic-finding").length===21);
   filter("correction");const correctionQueue=await wait(()=>queue.querySelectorAll(".semantic-finding").length===3);
   filter("all");await wait(()=>queue.querySelectorAll(".semantic-queue>div").length===all);
   queue.open=false;
   const mandatory=!document.querySelector('.review-dimensions details:first-child option[value="na"]');
   return {allDecoded,allSizes,mono,reverse,hidden,mandatory,routed,masterOnly,restored,currentScope,heldScope,sourceQueue,missingQueue,completeSubjects,visualFindings,correctionQueue,inventory:all===21,subjects:subjects===17,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(semantics))assert.equal(value,true,"semantic icons "+key);
  await browser.evaluate('document.querySelector(".semantic-references").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-semantic-icons-"+width+".png"));
  if(width===1440){
   for(const category of ["productivity","communication","media","system","services"]){
    for(const appearance of ["Color","Mono","Reverse"]){
     await browser.evaluate(`(async()=>{const r=document.querySelector(".semantic-references"),s=r.querySelector("select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,"${category}");s.dispatchEvent(new Event("change",{bubbles:true}));[...r.querySelectorAll(".collection-controls button")].find(b=>b.textContent==="${appearance}").click();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await Promise.all([...r.querySelectorAll("img")].map(i=>i.decode()));r.scrollIntoView({block:"start"});})()`);
     await browser.screenshot(join(directory,"gc-ui-semantic-"+category+"-"+appearance.toLowerCase()+".png"));
    }
   }
  }
  if(width===1440){
   await browser.evaluate('(()=>{const q=document.querySelector(".semantic-inventory");q.open=true;q.scrollIntoView({block:"start"});})()');
   await browser.screenshot(join(directory,"gc-ui-semantic-inventory.png"));
   await browser.evaluate('document.querySelector(".semantic-inventory").open=false');
  }
  const collection=await browser.evaluate(`(async()=>{
   const root=document.querySelector(".foundry"),r=root.querySelector(".identity-collection"),v=root.querySelector(".identity-vault");r.querySelector(".collection-legacy").open=true;
   const btn=t=>[...r.querySelectorAll(".collection-detail button")].find(b=>b.textContent===t),vbtn=t=>[...v.querySelectorAll("button")].find(b=>b.textContent===t);
   const wait=async f=>{for(let i=0;i<120;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const original=root.querySelector(".foundry-edit-surface").innerHTML,lettering=root.querySelector(".typography-name input").value;
   const choices=[...r.querySelectorAll(".collection-row")];const count=choices.length===2;
   choices[1].click();const selected=await wait(()=>r.querySelector(".collection-detail h3").textContent==="Margin Fold");
   btn("Mono").click();const mono=await wait(()=>r.querySelector(".collection-proof").dataset.appearance==="mono");
   btn("Reverse").click();const reverse=await wait(()=>r.querySelector(".collection-proof").dataset.appearance==="reverse");
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data="",name="";
   URL.createObjectURL=function(b){if(b.type==="application/json")void b.text().then(t=>data=t);return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn("Download candidate").click();const downloaded=await wait(()=>data.includes("goreecloud-identity-vault"));
   const file=JSON.parse(data),draft=file.disposition==="draft-not-approved"&&file.micro.layers.length===2&&file.lettering.lettering.text==="GoreeCloud Notes"&&name==="notes-margin-fold.gcvault.json";
   btn("Stage candidate").click();const staged=await wait(()=>!!vbtn("Open validated workspace")&&v.querySelector(".vault-pending").textContent.includes("Margin Fold"));
   const safe=root.querySelector(".foundry-edit-surface").innerHTML===original;
   vbtn("Open validated workspace").click();const opened=await wait(()=>root.querySelector(".typography-name input").value==="GoreeCloud Notes");
   vbtn("Recover previous workspace").click();const recovered=await wait(()=>root.querySelector(".typography-name input").value===lettering);
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   return {count,selected,mono,reverse,downloaded,draft,staged,safe,opened,recovered,untouched:root.querySelector(".foundry-edit-surface").innerHTML===original,fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(collection))assert.equal(value,true,"collection "+key);
  await browser.evaluate('document.querySelector(".identity-collection").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-web-collection-"+width+".png"));
  if(width===1440){
   for(const [i,name] of ["index-leaf","margin-fold"].entries()){
    for(const appearance of ["Color","Mono","Reverse"]){
     await browser.evaluate(`(async()=>{const r=document.querySelector(".identity-collection");r.querySelectorAll(".collection-row")[${i}].click();[...r.querySelectorAll(".collection-detail .collection-controls button")].find(b=>b.textContent==="${appearance}").click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));r.querySelector(".collection-detail").scrollIntoView({block:"center"});})()`);
     await browser.screenshot(join(directory,"gc-ui-collection-"+name+"-"+appearance.toLowerCase()+".png"));
    }
   }
  }

  const kit=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),btn=[...r.querySelectorAll("button")].find(b=>b.textContent==="Export icon kit");
   const selector=r.querySelector('select[aria-label="Export platform"]');
   Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(selector,"general");selector.dispatchEvent(new Event("change",{bubbles:true}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

   const wait=async f=>{for(let i=0;i<200;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data=null,name="";
   URL.createObjectURL=function(b){if(b.type==="application/zip")void b.arrayBuffer().then(a=>data=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn.click();const done=await wait(()=>data&&r.querySelector('[role=status]').textContent.startsWith("Draft icon kit prepared"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   if(!done)return {done:false};
   const v=new DataView(data.buffer),dec=new TextDecoder(),files=new Map();let p=0;
   while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+n;files.set(dec.decode(data.slice(p+30,start)),data.slice(start,start+z));p=start+z;}
   const manifest=JSON.parse(dec.decode(files.get("manifest.json")));
   let verified=true;
   for(const f of manifest.files){const bytes=files.get(f.name);const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");verified&&=hash===f.sha256&&bytes.length===f.bytes;}
   let dimensions=true,transparent=true;
   for(const n of manifest.pngSizes){const img=await createImageBitmap(new Blob([files.get("png/icon-"+n+".png")],{type:"image/png"}));dimensions&&=img.width===n&&img.height===n;const c=document.createElement("canvas");c.width=c.height=n;const ctx=c.getContext("2d");ctx.drawImage(img,0,0);transparent&&=ctx.getImageData(n-1,n-1,1,1).data[3]===0;img.close();}
   const ico=files.get("favicon.ico"),iv=new DataView(ico.buffer,ico.byteOffset,ico.byteLength);
   let iconEntries=iv.getUint16(2,true)===1&&iv.getUint16(4,true)===6;
   for(const [i,n] of manifest.icoSizes.entries()){const k=6+16*i,off=iv.getUint32(k+12,true),length=iv.getUint32(k+8,true);const expected=files.get("png/icon-"+n+".png");iconEntries&&=ico[k]===(n===256?0:n)&&length===expected.length&&ico.slice(off,off+length).every((x,j)=>x===expected[j]);}
   return {done,filename:name==="identity-candidate-kit.zip",count:files.size===14,verified,dimensions,transparent,iconEntries,draft:manifest.disposition==="draft-not-approved",fit:document.documentElement.scrollWidth<=innerWidth};
  })()`);
  for(const [key,value] of Object.entries(kit))assert.equal(value,true,"kit "+key);
  const android=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),btn=[...r.querySelectorAll("button")].find(b=>b.textContent==="Export Android kit");
   const selector=r.querySelector('select[aria-label="Export platform"]');
   Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(selector,"android");selector.dispatchEvent(new Event("change",{bubbles:true}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

   const wait=async f=>{for(let i=0;i<200;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data=null,name="";
   URL.createObjectURL=function(b){if(b.type==="application/zip")void b.arrayBuffer().then(a=>data=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn.click();const done=await wait(()=>data&&r.querySelector('[role=status]').textContent.startsWith("Draft Android resources prepared"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   if(!done)return {done:false};
   const v=new DataView(data.buffer),dec=new TextDecoder(),files=new Map();let p=0;
   while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+n;files.set(dec.decode(data.slice(p+30,start)),data.slice(start,start+z));p=start+z;}
   const manifest=JSON.parse(dec.decode(files.get("manifest.json")));let verified=true,dimensions=true,pixels=true,monochrome=true;
   for(const f of manifest.files){
    const bytes=files.get(f.name);const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");verified&&=hash===f.sha256&&bytes.length===f.bytes;
    if(!f.name.endsWith(".png"))continue;
    const density=f.name.split("/")[1].split("-")[1],factor={mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4}[density],legacy=f.name.includes("/mipmap-"),n=(legacy?48:108)*factor;
    const img=await createImageBitmap(new Blob([bytes],{type:"image/png"}));dimensions&&=img.width===n&&img.height===n;
    const c=document.createElement("canvas");c.width=c.height=n;const ctx=c.getContext("2d");ctx.drawImage(img,0,0);img.close();
    const rgba=ctx.getImageData(0,0,n,n).data;pixels&&=rgba[3]===(legacy?255:0)&&rgba[(n*n-1)*4+3]===(legacy?255:0);
    if(f.name.includes("monochrome"))for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]&& (rgba[i]||rgba[i+1]||rgba[i+2]))monochrome=false;
   }
   const xml26=dec.decode(files.get("res/mipmap-anydpi-v26/gc_candidate_launcher.xml")),xml33=dec.decode(files.get("res/mipmap-anydpi-v33/gc_candidate_launcher.xml"));
   const result={done,filename:name==="identity-android-draft.zip",count:files.size===20,verified,dimensions,pixels,monochrome,qualifiers:!xml26.includes("<monochrome")&&xml33.includes("<monochrome"),fit:document.documentElement.scrollWidth<=innerWidth};
   if(${width}===1440){let binary="";for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));result.archive=btoa(binary);}
   return result;
  })()`);
  const {archive,...androidChecks}=android;
  for(const [key,value] of Object.entries(androidChecks))assert.equal(value,true,"android "+key);
  if(archive&&process.env.GC_ANDROID_ICON_EVIDENCE){const {writeFile}=await import("node:fs/promises");await writeFile(process.env.GC_ANDROID_ICON_EVIDENCE,Buffer.from(archive,"base64"));}
  const apple=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),btn=[...r.querySelectorAll("button")].find(b=>b.textContent==="Export Apple kit");
   const selector=r.querySelector('select[aria-label="Export platform"]');
   Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(selector,"apple");selector.dispatchEvent(new Event("change",{bubbles:true}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

   const wait=async f=>{for(let i=0;i<200;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data=null,name="";
   URL.createObjectURL=function(b){if(b.type==="application/zip")void b.arrayBuffer().then(a=>data=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn.click();const done=await wait(()=>data&&r.querySelector('[role=status]').textContent.startsWith("Draft Apple catalog prepared"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   if(!done)return {done:false,error:r.querySelector('[role=status]').textContent};
   const v=new DataView(data.buffer),dec=new TextDecoder(),files=new Map();let p=0;
   while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+n;files.set(dec.decode(data.slice(p+30,start)),data.slice(start,start+z));p=start+z;}
   const read=n=>JSON.parse(dec.decode(files.get(n))),m=read("manifest.json"),root="Assets.xcassets/",ios=root+"GCandidateIOS.appiconset/",mac=root+"GCandidateMac.appiconset/";
   let verified=true,dimensions=true,opaque=true;
   for(const f of m.files){const bytes=files.get(f.name);const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");verified&&=hash===f.sha256&&bytes.length===f.bytes;}
   for(const dir of [ios,mac])for(const slot of read(dir+"Contents.json").images){
    const bytes=files.get(dir+slot.filename),n=Number(slot.size.split("x")[0])*Number(slot.scale?.[0]??1);
    const img=await createImageBitmap(new Blob([bytes],{type:"image/png"}));dimensions&&=img.width===n&&img.height===n;
    const c=document.createElement("canvas");c.width=c.height=n;const ctx=c.getContext("2d");ctx.drawImage(img,0,0);img.close();
    const rgba=ctx.getImageData(0,0,n,n).data;opaque&&=bytes[25]===2&&bytes[24]===8&&rgba[0]===24&&rgba[1]===35&&rgba[2]===61;
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]!==255)opaque=false;
   }
   const result={done,filename:name==="identity-apple-draft.zip",count:files.size===16,verified,dimensions,opaque,slots:read(ios+"Contents.json").images.length===1&&read(mac+"Contents.json").images.length===10,draft:m.disposition==="draft-not-approved",fit:document.documentElement.scrollWidth<=innerWidth};
   if(${width}===1440){let binary="";for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));result.archive=btoa(binary);}
   return result;
  })()`);
  const {archive:appleArchive,...appleChecks}=apple;
  for(const [key,value] of Object.entries(appleChecks))assert.equal(value,true,"apple "+key);
  if(appleArchive&&process.env.GC_APPLE_ICON_EVIDENCE){const {writeFile}=await import("node:fs/promises");await writeFile(process.env.GC_APPLE_ICON_EVIDENCE,Buffer.from(appleArchive,"base64"));}
  const windows=await browser.evaluate(`(async()=>{
   const r=document.querySelector(".foundry"),btn=[...r.querySelectorAll("button")].find(b=>b.textContent==="Export Windows kit");
   const selector=r.querySelector('select[aria-label="Export platform"]');
   Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(selector,"windows");selector.dispatchEvent(new Event("change",{bubbles:true}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

   const wait=async f=>{for(let i=0;i<200;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const oldURL=URL.createObjectURL,oldClick=HTMLAnchorElement.prototype.click;let data=null,name="";
   URL.createObjectURL=function(b){if(b.type==="application/zip")void b.arrayBuffer().then(a=>data=new Uint8Array(a));return oldURL.call(URL,b);};
   HTMLAnchorElement.prototype.click=function(){if(this.download)name=this.download;else return oldClick.call(this);};
   btn.click();const done=await wait(()=>data&&r.querySelector('[role=status]').textContent.startsWith("Draft Windows resources prepared"));
   URL.createObjectURL=oldURL;HTMLAnchorElement.prototype.click=oldClick;
   if(!done)return {done:false,error:r.querySelector('[role=status]').textContent};
   const v=new DataView(data.buffer),dec=new TextDecoder(),files=new Map();let p=0;
   while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+n;files.set(dec.decode(data.slice(p+30,start)),data.slice(start,start+z));p=start+z;}
   const m=JSON.parse(dec.decode(files.get("manifest.json")));let verified=true,dimensions=true,transparent=true,iconEntries=true;
   const decode=async(bytes,n)=>{const im=await createImageBitmap(new Blob([bytes],{type:"image/png"}));dimensions&&=im.width===n&&im.height===n;const c=document.createElement("canvas");c.width=c.height=n;const ctx=c.getContext("2d");ctx.drawImage(im,0,0);im.close();transparent&&=ctx.getImageData(0,0,1,1).data[3]===0&&ctx.getImageData(n-1,n-1,1,1).data[3]===0;};
   for(const f of m.files){const bytes=files.get(f.name);const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");verified&&=hash===f.sha256&&bytes.length===f.bytes;}
   for(const [role,base] of [["Square44x44Logo",44],["Square150x150Logo",150],["StoreLogo",50]])for(const scale of m.scales)await decode(files.get("Assets/"+role+(scale===100?"":".scale-"+scale)+".png"),base*scale/100);
   for(const n of m.targetSizes)await decode(files.get("Assets/Square44x44Logo.targetsize-"+n+".png"),n);
   const ico=files.get("desktop/application.ico"),iv=new DataView(ico.buffer,ico.byteOffset,ico.byteLength);iconEntries=iv.getUint16(2,true)===1&&iv.getUint16(4,true)===7;
   for(const [i,n] of m.icoSizes.entries()){const k=6+16*i,off=iv.getUint32(k+12,true),len=iv.getUint32(k+8,true);iconEntries&&=ico[k]===(n===256?0:n)&&off+len<=ico.length;await decode(ico.slice(off,off+len),n);}
   const result={done,filename:name==="identity-windows-draft.zip",count:files.size===17,verified,dimensions,transparent,iconEntries,draft:m.disposition==="draft-not-approved",fit:document.documentElement.scrollWidth<=innerWidth};
   if(${width}===1440){let binary="";for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));result.archive=btoa(binary);}
   return result;
  })()`);
  const {archive:windowsArchive,...windowsChecks}=windows;
  for(const [key,value] of Object.entries(windowsChecks))assert.equal(value,true,"windows "+key);
  if(windowsArchive&&process.env.GC_WINDOWS_ICON_EVIDENCE){const {writeFile}=await import("node:fs/promises");await writeFile(process.env.GC_WINDOWS_ICON_EVIDENCE,Buffer.from(windowsArchive,"base64"));}
  await browser.evaluate('document.querySelector(".windows-kit").scrollIntoView({block:"center"})');
  const singleProfile=await browser.evaluate('document.querySelectorAll(".export-center .foundry-kit:not([hidden])").length===1 && !document.querySelector(".windows-kit").hidden');
  assert.equal(singleProfile,true,"single visible export profile");
  await browser.screenshot(join(directory,"gc-ui-web-windows-"+width+".png"));
  await browser.evaluate(`(async()=>{const s=document.querySelector('select[aria-label="Export platform"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,"apple");s.dispatchEvent(new Event("change",{bubbles:true}));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector(".apple-kit").scrollIntoView({block:"center"});})()`);
  await browser.screenshot(join(directory,"gc-ui-web-apple-"+width+".png"));
  await browser.evaluate(`(async()=>{const s=document.querySelector('select[aria-label="Export platform"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,"android");s.dispatchEvent(new Event("change",{bubbles:true}));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector(".android-kit").scrollIntoView({block:"center"});})()`);
  await browser.screenshot(join(directory,"gc-ui-web-android-"+width+".png"));
  await browser.evaluate(`(async()=>{const s=document.querySelector('select[aria-label="Export platform"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,"general");s.dispatchEvent(new Event("change",{bubbles:true}));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector(".foundry-kit").scrollIntoView({block:"center"});})()`);
  await browser.screenshot(join(directory,"gc-ui-web-compiler-"+width+".png"));
  await browser.evaluate('document.activeElement.blur();window.scrollTo(0,0)');
  await browser.screenshot(join(directory,"gc-ui-web-foundry-"+width+".png"));
  await browser.evaluate('document.querySelector(".foundry-inspector").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-web-foundry-inspector-"+width+".png"));
  console.log("React workspace Chromium "+width+": inventory, local files, modes, reset, tokens and fit passed");
 }
}
