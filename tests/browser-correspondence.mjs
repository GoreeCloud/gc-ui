import assert from "node:assert/strict";
export async function verifyCorrespondence({browser,base}) {
  const url=base+"/lab/correspondence-workspace.html";
  const change=(id,value,event="change")=>browser.evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}))})()`);
  const click=id=>browser.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`);
  const settle=()=>browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
  const layout=()=>browser.evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,panes:["nav","list","detail"].map(id=>!document.getElementById("cw-"+id).hidden),folder:!document.getElementById("cw-folder-control").hidden,columns:getComputedStyle(document.getElementById("cw-workspace")).gridTemplateColumns.split(" ").length})`);
  const subject=()=>browser.evaluate('document.getElementById("cw-subject").textContent');
  const state=()=>browser.evaluate('document.activeElement.id');
  for(const width of [320,390,768,900,1152,1440]){
    await browser.setViewport(width,900);await browser.navigate(url);
    for(const theme of ["light","dark"]){
      await change("cw-theme",theme);
      assert.equal(await browser.evaluate('document.documentElement.dataset.gcTheme'),theme);
      let s=await layout();assert.equal(s.width,width);assert.ok(s.scroll<=width+1,"overflow "+width+" "+theme);
      assert.deepEqual(s.panes,width>=1152?[true,true,true]:width>=768?[false,true,true]:[false,true,false]);
      assert.equal(s.columns,width>=1152?5:width>=768?3:1);
      assert.equal(s.folder,width<1152);
      assert.equal(await browser.evaluate('document.querySelectorAll(".gc-card").length'),0);
    }
  }
  // Desktop width controls use actual CSS tracks, not just labels.
  const track=()=>browser.evaluate('["cw-nav","cw-list","cw-detail"].map(id=>document.getElementById(id).getBoundingClientRect().width)');
  const initial=await track();
  assert.equal(await browser.evaluate('document.getElementById("cw-nav-controls").open'),false);
  assert.equal(await browser.evaluate('document.getElementById("cw-list-controls").open'),false);
  await browser.evaluate('document.querySelector("#cw-nav-controls summary").click();document.querySelector("#cw-list-controls summary").click()');
  assert.equal(await browser.evaluate('document.getElementById("cw-nav-controls").open&&document.getElementById("cw-list-controls").open'),true);
  await change("cw-nav-size","288","input");await change("cw-list-size","384","input");
  const expanded=await track();assert.ok(expanded[0]>initial[0]&&expanded[1]>initial[1]&&expanded[2]<initial[2]);
  assert.ok(expanded[2]>=320);
  assert.equal(await browser.evaluate('document.getElementById("cw-nav-size").getAttribute("aria-valuetext")'),"288 pixels");
  await browser.evaluate('document.querySelector("[data-message=library]").click()');
  assert.equal(await subject(),"Library visit");
  await browser.evaluate('document.querySelector("[data-folder=archive]").click()');
  await browser.evaluate('document.querySelector("[data-message=photos]").click()');
  await browser.evaluate('document.querySelector("[data-folder=inbox]").click()');assert.equal(await subject(),"Library visit");
  await browser.evaluate('document.querySelector("[data-folder=archive]").click()');assert.equal(await subject(),"Photo selection");
  await browser.evaluate('document.getElementById("cw-nav-size").focus()');
  await browser.setViewport(900,900);await settle();assert.equal(await state(),"cw-folder");
  assert.equal(await subject(),"Photo selection");assert.deepEqual((await layout()).panes,[false,true,true]);
  await browser.evaluate('document.getElementById("cw-list-size").focus()');
  await browser.setViewport(390,900);await settle();
  assert.equal(await browser.evaluate('document.activeElement.dataset.message'),"photos");
  assert.deepEqual((await layout()).panes,[false,true,false]);
  await browser.evaluate('document.querySelector("[data-message=recipes]").click()');assert.equal(await state(),"cw-subject");
  assert.deepEqual((await layout()).panes,[false,false,true]);
  await click("cw-back");assert.equal(await browser.evaluate('document.activeElement.dataset.message'),"recipes");
  await browser.evaluate('document.querySelector("[data-message=photos]").click()');
  await browser.evaluate('document.getElementById("cw-back").focus()');
  await browser.setViewport(1440,900);await settle();assert.equal(await state(),"cw-subject");
  assert.deepEqual((await layout()).panes,[true,true,true]);
  assert.deepEqual(await track(),expanded);
  await click("cw-reset-width");assert.deepEqual(await track(),initial);
  await browser.setViewport(320,900);await settle();assert.deepEqual((await layout()).panes,[false,false,true]);
  await change("cw-folder","inbox");assert.deepEqual((await layout()).panes,[false,true,false]);assert.equal(await subject(),"Library visit");
  assert.equal(await browser.evaluate('document.querySelector("#cw-messages [aria-pressed=true]").dataset.message'),"library");
  await browser.setViewport(1440,900);await browser.navigate(url);
  const key=(id,key,shiftKey=false)=>browser.evaluate(`document.getElementById(${JSON.stringify(id)}).dispatchEvent(new KeyboardEvent("keydown",{key:${JSON.stringify(key)},shiftKey:${shiftKey},bubbles:true,cancelable:true}))`);
  await key("cw-nav-divider","ArrowRight");assert.equal((await track())[0],248);
  await key("cw-nav-divider","ArrowLeft",true);assert.equal((await track())[0],216);
  await key("cw-nav-divider","End");assert.equal((await track())[0],288);
  await key("cw-list-divider","Home");assert.equal((await track())[1],256);
  await key("cw-list-divider","End");assert.equal((await track())[1],384);
  assert.equal(await browser.evaluate('document.getElementById("cw-list-divider").getAttribute("aria-valuenow")'),"384");
  await browser.setViewport(1152,900);await settle();assert.ok((await track())[2]>=320);
  await browser.setViewport(768,900);await settle();assert.ok((await track())[2]>=320);
  await browser.evaluate('document.getElementById("cw-list-divider").focus()');
  await browser.setViewport(390,900);await settle();
  assert.equal(await browser.evaluate('document.activeElement.dataset.message'),"garden");
  assert.deepEqual((await layout()).panes,[false,true,false]);
  await browser.setViewport(1440,900);await settle();assert.equal((await track())[0],288);assert.equal((await track())[1],384);
  await browser.evaluate('document.documentElement.dir="rtl"');
  await key("cw-nav-divider","ArrowRight");assert.equal((await track())[0],280);
  await key("cw-nav-divider","ArrowLeft");assert.equal((await track())[0],288);
  // Display modes are separate from width and mailbox preferences.
  await browser.setViewport(1440,900);await browser.navigate(url);
  await change("cw-nav-size","280","input");await change("cw-list-size","370","input");
  await browser.evaluate('document.querySelector("[data-message=library]").click()');
  await click("cw-sidebar-toggle");
  assert.deepEqual((await layout()).panes,[false,true,true]);assert.equal((await layout()).columns,3);
  assert.equal((await layout()).folder,true);
  assert.equal(await browser.evaluate('document.getElementById("cw-sidebar-toggle").getAttribute("aria-expanded")'),"false");
  assert.equal(await subject(),"Library visit");assert.equal((await track())[1],370);
  await change("cw-folder","archive");await browser.evaluate('document.querySelector("[data-message=photos]").click()');
  await click("cw-focus-toggle");assert.deepEqual((await layout()).panes,[false,false,true]);
  assert.equal((await layout()).columns,1);assert.equal((await layout()).folder,false);
  assert.equal(await state(),"cw-subject");assert.equal(await subject(),"Photo selection");
  assert.equal(await browser.evaluate('document.getElementById("cw-focus-toggle").getAttribute("aria-pressed")'),"true");
  await browser.setViewport(390,900);await settle();assert.deepEqual((await layout()).panes,[false,false,true]);
  await browser.setViewport(1440,900);await settle();assert.deepEqual((await layout()).panes,[false,false,true]);
  await key("cw-focus-toggle","Escape");assert.deepEqual((await layout()).panes,[false,true,true]);
  assert.equal(await state(),"cw-focus-toggle");assert.equal((await track())[1],370);
  await click("cw-sidebar-toggle");assert.deepEqual((await layout()).panes,[true,true,true]);assert.equal((await track())[0],280);
  await change("cw-folder","inbox");assert.equal(await subject(),"Library visit");
  await browser.setViewport(390,900);await settle();await change("cw-folder","inbox");
  assert.deepEqual((await layout()).panes,[false,true,false]);
  await click("cw-focus-toggle");assert.deepEqual((await layout()).panes,[false,false,true]);
  await click("cw-focus-toggle");assert.deepEqual((await layout()).panes,[false,true,false]);
  assert.equal(await state(),"cw-focus-toggle");
  await browser.setViewport(1440,900);await settle();await browser.evaluate('document.getElementById("cw-sidebar-toggle").focus()');
  await browser.setViewport(900,900);await settle();assert.equal(await state(),"cw-folder");
  // Contextual inspector uses the selected message and available reader width.
  const inspector=()=>browser.evaluate(`({visible:!document.getElementById("cw-inspector").hidden,folder:document.getElementById("cw-inspector-folder").textContent,position:document.getElementById("cw-inspector-position").textContent,paragraphs:document.getElementById("cw-inspector-paragraphs").textContent,columns:getComputedStyle(document.querySelector(".cw-reader-content")).gridTemplateColumns.split(" ").length})`);
  await browser.setViewport(1440,900);await browser.navigate(url);
  assert.equal((await inspector()).visible,false);
  await change("cw-nav-size","288","input");await change("cw-list-size","384","input");
  await click("cw-inspector-toggle");assert.equal(await state(),"cw-inspector-title");
  assert.deepEqual(await inspector(),{visible:true,folder:"Inbox",position:"1 of 3",paragraphs:"2",columns:1});
  await click("cw-sidebar-toggle");assert.equal((await inspector()).columns,2);
  await browser.evaluate('document.querySelector("[data-message=walk]").click()');
  assert.equal((await inspector()).position,"3 of 3");assert.equal((await inspector()).paragraphs,"1");
  await change("cw-folder","archive");assert.equal((await inspector()).folder,"Archive");assert.equal((await inspector()).position,"1 of 2");
  await browser.evaluate('document.getElementById("cw-inspector-close").focus()');
  await browser.setViewport(390,900);await settle();assert.equal((await inspector()).visible,true);assert.equal((await inspector()).columns,1);
  assert.equal(await state(),"cw-inspector-close");assert.ok((await layout()).scroll<=391);
  await key("cw-inspector-close","Escape");assert.equal((await inspector()).visible,false);assert.equal(await state(),"cw-inspector-toggle");
  await click("cw-inspector-toggle");await click("cw-focus-toggle");assert.equal((await inspector()).visible,false);
  await click("cw-focus-toggle");assert.equal((await inspector()).visible,true);
  await click("cw-back");assert.equal((await inspector()).visible,false);
  await browser.evaluate('document.querySelector("[data-message=photos]").click()');
  assert.equal((await inspector()).visible,true);assert.equal((await inspector()).position,"2 of 2");
  await click("cw-inspector-close");assert.equal((await inspector()).visible,false);assert.equal(await state(),"cw-inspector-toggle");
  console.log("Correspondence: 12 layout cases, resizing, display modes, contextual inspector and adaptive focus passed");
}

// Real browser input; the CDP adapter is supplied by browser-smoke.mjs.
export async function verifyCorrespondencePointer({browser,base}) {
  await browser.setViewport(1440,900);
  await browser.navigate(base+"/lab/correspondence-workspace.html");
  await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
  const geom=()=>browser.evaluate('document.getElementById("cw-nav").getBoundingClientRect().width');
  const point=()=>browser.evaluate('(()=>{const r=document.getElementById("cw-nav-divider").getBoundingClientRect();return [r.x+r.width/2,r.y+50]})()');
  let [x,y]=await point();
  await browser.mouse("mouseMoved",x,y);await browser.mouse("mousePressed",x,y,1);await browser.mouse("mouseMoved",x+31,y,1);await browser.mouse("mouseReleased",x+31,y);
  assert.equal(await geom(),271);
  [x,y]=await point();await browser.mouse("mouseMoved",x,y);await browser.mouse("mousePressed",x,y,1);await browser.mouse("mouseMoved",x-28,y,1);
  assert.equal(await geom(),243);await browser.key("Escape","Escape",27);assert.equal(await geom(),271);await browser.mouse("mouseReleased",x-28,y);
  await browser.key("ArrowRight","ArrowRight",39);assert.equal(await geom(),279);
  // Explicit pointer-cancel regression while a real pointer is captured.
  [x,y]=await point();await browser.mouse("mouseMoved",x,y);await browser.mouse("mousePressed",x,y,1);await browser.mouse("mouseMoved",x-20,y,1);
  assert.equal(await geom(),259);
  await browser.evaluate('document.getElementById("cw-nav-divider").dispatchEvent(new PointerEvent("pointercancel",{pointerId:1,bubbles:true}))');
  assert.equal(await geom(),279);await browser.mouse("mouseReleased",x-20,y);
  // Native capture loss must also restore the width.
  [x,y]=await point();await browser.mouse("mouseMoved",x,y);await browser.mouse("mousePressed",x,y,1);await browser.mouse("mouseMoved",x-10,y,1);
  assert.equal(await geom(),269);
  await browser.evaluate('document.getElementById("cw-nav-divider").releasePointerCapture(1)');
  await browser.mouse("mouseMoved",x-11,y,1);assert.equal(await geom(),279);await browser.mouse("mouseReleased",x-11,y);
  console.log("Correspondence: real mouse drag, Escape, cancellation, capture loss and keyboard passed");
}
