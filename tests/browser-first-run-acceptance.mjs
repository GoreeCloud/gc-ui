/** First-run lab acceptance in the existing isolated Chromium runner. */
import assert from "node:assert/strict";
export async function verifyFirstRunLab({browser,base,directory,join}) {
  const cases = [
    {name:"desktop-light",width:1440,height:900,dark:false,forcedColors:false},
    {name:"mobile-dark",width:390,height:844,dark:true,forcedColors:false},
    {name:"compact-forced",width:320,height:760,dark:false,forcedColors:true}
  ];
  for (const c of cases) {
    await browser.setViewport(c.width,c.height,{dark:c.dark,forcedColors:c.forcedColors,reducedMotion:true});
    await browser.navigate(base+"/lab/first-run.html");
    const ready = await browser.evaluate(`(async()=>{
      for(let n=0;n<60;n++){
        if(!document.getElementById("wizard").hidden &&
           document.getElementById("step-heading").textContent==="Welcome to Files") return true;
        await new Promise(r=>setTimeout(r,50));
      }
      return false;
    })()`);
    assert.equal(ready,true,c.name+": first launch");
    const welcome=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const d=document,$=id=>d.getElementById(id),root=d.documentElement;
      const style=getComputedStyle($("wizard"));
      return {viewport:innerWidth,width:root.clientWidth,scroll:root.scrollWidth,
        workspaceHidden:$("workspace").hidden,progress:$("progress").textContent,
        cardCount:d.querySelectorAll("main .gc-card,main .gc-surface").length,
        shadow:style.boxShadow,radius:style.borderRadius,
        forced:matchMedia("(forced-colors: active)").matches};
    })())`));
    assert.equal(welcome.viewport,c.width);
    assert.ok(welcome.scroll<=welcome.width+1,c.name+": welcome overflow "+JSON.stringify(welcome));
    assert.equal(welcome.workspaceHidden,true);
    assert.equal(welcome.progress,"Step 1 of 3");
    assert.equal(welcome.cardCount,0);
    assert.equal(welcome.shadow,"none");
    assert.equal(welcome.radius,"0px");
    assert.equal(welcome.forced,c.forcedColors);
    assert.equal(await browser.evaluate("document.documentElement.dataset.gcTheme"),c.dark?"dark":"light");
    await browser.evaluate('document.getElementById("next").focus()');
    await browser.pressSpace();
    const required=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id);
      const headingFocused=document.activeElement===$("step-heading");
      $("next").click();
      return {headingFocused,heading:$("step-heading").textContent,
        error:$("validation").textContent,skipHidden:$("skip").hidden,
        invalid:document.querySelector('[name="density"]').getAttribute("aria-invalid"),
        focus:document.activeElement?.name};
    })())`));
    assert.equal(required.headingFocused,true,c.name+": transition focus");
    assert.equal(required.heading,"Make it yours");
    assert.match(required.error,/Choose a workspace density/);
    assert.equal(required.skipHidden,true);
    assert.equal(required.invalid,"true");
    assert.equal(required.focus,"density");
    await browser.evaluate(`document.querySelector('[name="density"][value="compact"]').click()`);
    const chosen=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const root=document.documentElement;
      return {width:root.clientWidth,scroll:root.scrollWidth,error:document.getElementById("validation").textContent,
        checked:document.querySelector('[name="density"][value="compact"]').checked};
    })())`));
    assert.ok(chosen.scroll<=chosen.width+1,c.name+": setup overflow");
    assert.equal(chosen.error,"");
    assert.equal(chosen.checked,true);
    const shot=await browser.screenshot(join(directory,"gc-ui-first-run-setup-"+c.name+".png"));
    assert.equal(shot.width,c.width);
    await browser.evaluate('document.getElementById("next").click()');
    const appearance=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id);
      document.querySelector('[name="appearance"][value="${c.dark?"dark":"light"}"]').click();
      $("back").click();
      const preserved=document.querySelector('[name="density"][value="compact"]').checked;
      $("next").click();
      const skipVisible=!$("skip").hidden;
      return {preserved,skipVisible,theme:document.documentElement.dataset.gcTheme};
    })())`));
    assert.equal(appearance.preserved,true);
    assert.equal(appearance.skipVisible,true);
    assert.equal(appearance.theme,c.dark?"dark":"light");
    await browser.evaluate(`document.getElementById("${c.name==="desktop-light"?"next":"skip"}").click()`);
    const completed=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id),root=document.documentElement;
      return {wizardHidden:$("wizard").hidden,workspaceHidden:$("workspace").hidden,
        focus:document.activeElement?.id,density:$("workspace").dataset.density,
        rows:$("results").children.length,tip:$("tip-text").textContent,
        width:root.clientWidth,scroll:root.scrollWidth};
    })())`));
    assert.equal(completed.wizardHidden,true);
    assert.equal(completed.workspaceHidden,false);
    assert.equal(completed.focus,"workspace-heading");
    assert.equal(completed.density,"compact");
    assert.equal(completed.rows,4);
    assert.match(completed.tip,/Search sample files/);
    assert.ok(completed.scroll<=completed.width+1,c.name+": workspace overflow");
    const practice=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id);
      $("filter").value="garden";
      $("filter").dispatchEvent(new Event("input",{bubbles:true}));
      const filtered={rows:$("results").children.length,first:$("results").textContent,tip:$("tip-text").textContent};
      return filtered;
    })())`));
    assert.equal(practice.rows,1);
    assert.equal(practice.first,"Garden plan.md");
    assert.match(practice.tip,/Clear/);
    const tipShot=await browser.screenshot(join(directory,"gc-ui-first-run-tip-"+c.name+".png"));
    assert.equal(tipShot.width,c.width);
    await browser.evaluate('document.getElementById("clear").focus()');
    await browser.pressSpace();
    const replay=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id);
      const cleared=$("results").children.length===4 && $("filter").value==="" && $("tip").hidden;
      $("replay").click();
      const replayed=!$("tip").hidden && $("workspace").dataset.density==="compact";
      $("dismiss").click();
      return {cleared,replayed,dismissed:$("tip").hidden,focus:document.activeElement?.id};
    })())`));
    assert.deepEqual(replay,{cleared:true,replayed:true,dismissed:true,focus:"filter"});
    if(c.width===320){
      const zoom=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
        const root=document.documentElement;
        root.style.fontSize="200%";
        return {width:root.clientWidth,scroll:root.scrollWidth};
      })())`));
      assert.ok(zoom.scroll<=zoom.width+1,c.name+": text enlargement overflow "+JSON.stringify(zoom));
    }
    console.log("First-run browser acceptance "+c.name+": setup, focus, filtering, dismissal, replay and rendered bounds passed");
  }
  // Exercise optional tab continuity using the actual UI, then remove the synthetic record.
  const url=base+"/lab/first-run.html";
  const waitFor=async (id,expected)=>{
    const value=await browser.evaluate(`(async()=>{for(let n=0;n<60;n++){
      const el=document.getElementById(${JSON.stringify(id)});
      if(el&&el.getClientRects().length>0&&!el.closest("[hidden]")&&el.textContent.includes(${JSON.stringify(expected)}))return true;
      await new Promise(r=>setTimeout(r,50));
    }return false;})()`);
    assert.equal(value,true,"Continuity state did not render: "+expected);
  };
  await browser.setViewport(390,844,{dark:false,forcedColors:false});
  await browser.navigate(url);
  await waitFor("step-heading","Welcome to Files");
  await browser.evaluate(`(()=>{const $=id=>document.getElementById(id);
    $("remember").click();$("next").click();
    document.querySelector('[name="density"][value="compact"]').click();
    $("next").click();})()`);
  await browser.navigate(url);
  await waitFor("step-heading","Set the mood");
  assert.equal(await browser.evaluate('document.getElementById("remember").checked'),true);
  await browser.evaluate('document.getElementById("skip").click()');
  await browser.navigate(url);
  await waitFor("workspace-heading","Find your files");
  assert.equal(await browser.evaluate('document.getElementById("workspace").dataset.density'),"compact");
  await browser.evaluate(`(()=>{const $=id=>document.getElementById(id);
    $("filter").value="garden";$("filter").dispatchEvent(new Event("input",{bubbles:true}));
    $("dismiss").click();})()`);
  await browser.navigate(url);
  await waitFor("workspace-heading","Find your files");
  assert.equal(await browser.evaluate('document.getElementById("filter").value'),"");
  assert.equal(await browser.evaluate('document.getElementById("tip").hidden'),true);
  await browser.evaluate('document.getElementById("remember").click()');
  assert.equal(await browser.evaluate('document.getElementById("workspace").hidden'),false);
  await browser.navigate(url);
  await waitFor("step-heading","Welcome to Files");
  assert.equal(await browser.evaluate('document.getElementById("remember").checked'),false);
  console.log("First-run tab continuity: opt-in, interruption, returning launch, minimization, dismissal and forgetting passed");
}
