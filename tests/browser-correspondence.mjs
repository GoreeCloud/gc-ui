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
      assert.equal(s.columns,width>=1152?3:width>=768?2:1);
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
  await change("cw-nav-size","3","input");await change("cw-list-size","3","input");
  const expanded=await track();assert.ok(expanded[0]>initial[0]&&expanded[1]>initial[1]&&expanded[2]<initial[2]);
  assert.ok(expanded[2]>=320);
  assert.equal(await browser.evaluate('document.getElementById("cw-nav-size").getAttribute("aria-valuetext")'),"Wide");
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
  console.log("Correspondence: 12 layout cases, width geometry, folder selection and adaptive focus passed");
}
