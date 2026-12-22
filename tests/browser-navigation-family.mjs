import assert from "node:assert/strict";
export async function verifyNavigationFamily({browser,base,directory,join}) {
  for(const [width,height,theme,forcedColors] of [[1440,900,"light",false],[390,844,"dark",false],[320,760,"light",true]]){
    await browser.setViewport(width,height,{dark:theme==="dark",forcedColors,reducedMotion:true});
    for(const pattern of ["top","segmented","inline","stacked","path","rail","viewport","window"]){
      await browser.navigate(base+"/lab/navigation.html?pattern="+pattern+"&theme="+theme+"&destination=recent");
      const ready=await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.navigationReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`);
      assert.equal(ready,true,pattern);
      const state=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const navs=[...document.querySelectorAll("nav")].filter(n=>n.getBoundingClientRect().width>0);const nav=navs[0], rect=nav.getBoundingClientRect();return {count:navs.length, current:nav.querySelector('[aria-current="page"]')?.textContent, width:document.documentElement.scrollWidth, left:rect.left,right:rect.right,radius:parseFloat(getComputedStyle(nav).borderRadius),targets:[...nav.querySelectorAll('a')].map(a=>a.getBoundingClientRect().height),heading:document.querySelector('#destination').textContent,selected:nav.querySelectorAll('[aria-current="page"]').length,position:getComputedStyle(nav).position,focusable:[...nav.querySelectorAll("a")].every(a=>a.tabIndex===0&&a.textContent.trim()),targetWidths:[...nav.querySelectorAll("a")].map(a=>a.getBoundingClientRect().width)};})())`));
      assert.equal(state.count,1,pattern);
      assert.equal(state.current,"Recent",pattern);
      assert.equal(state.heading,"Recent",pattern);
      assert.equal(state.selected,1,pattern);
      assert.equal(state.focusable,true,pattern);
      assert.ok(state.targetWidths.every(w=>w>=44),JSON.stringify({pattern,width,state}));
      if(pattern==="window")assert.equal(state.position,"relative");
      assert.ok(state.width<=width+1 && state.left>=0 && state.right<=width+1,JSON.stringify({pattern,width,state}));
      assert.ok(state.targets.every(h=>h>=44),JSON.stringify({pattern,width,state}));
      if(pattern!=="rail")assert.ok(state.radius>0,pattern);
      await new Promise(r=>setTimeout(r,250));
      if(pattern==="window"||pattern==="rail"&&width>600){
        const gap=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const t=q=>document.querySelector(q).getBoundingClientRect(),win=document.querySelector(".gc-window"),box=win?t(".gc-window"):t(".gc-navigation-rail");return {header:box.top-t("main > header").bottom,title:win?t(".gc-window__titlebar").top-box.top:0,side:win?99:Math.abs(t("#destination").left-box.right)}})())`));
        assert.ok(gap.header>=12&&gap.title<=2&&gap.side>=12,pattern+" spacing "+JSON.stringify(gap));
      }
      await browser.screenshot(join(directory,"gc-ui-nav-"+pattern+"-"+width+".png"));
      await browser.evaluate(`[...document.querySelectorAll("nav a")].find(a=>a.getBoundingClientRect().width>0&&a.textContent==="Files").click()`);
      let changed=false;
      for(let i=0;i<60&&!changed;i++){
        try { changed=await browser.evaluate('document.body?.dataset.navigationReady==="true" && document.querySelector("#destination")?.textContent==="Files"'); } catch { /* document context can change during native navigation */ }
        if(!changed)await new Promise(r=>setTimeout(r,100));
      }
      assert.equal(changed,true,pattern+" link should navigate");
    }
  }
  // Resize a focused destination rather than leaving focus on a hidden rail.
  await browser.setViewport(1440,900,{reducedMotion:true});
  await browser.navigate(base+"/lab/navigation.html?pattern=rail&theme=light&destination=recent");
  assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.navigationReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`),true);
  await browser.evaluate('document.querySelector("#rail-links a[aria-current]").focus()');
  await browser.setViewport(390,844,{reducedMotion:true});
  const focusOn=async selector=>browser.evaluate(`(async()=>{for(let i=0;i<30;i++){if(document.activeElement.matches(${JSON.stringify(selector)}))return true;await new Promise(r=>setTimeout(r,50));}return false})()`);
  assert.equal(await focusOn("#mobile-fallback a[aria-current]"),true,"Rail to dock focus handoff");
  await browser.setViewport(820,900,{reducedMotion:true});
  assert.equal(await focusOn("#rail-links a[aria-current]"),true,"Dock to rail focus handoff");
  const tablet=JSON.parse(await browser.evaluate('JSON.stringify({collapsed:document.querySelector(".gc-navigation-rail").dataset.gcCollapsed,visible:document.querySelector("#mobile-fallback").getBoundingClientRect().width===0})'));
  assert.deepEqual(tablet,{collapsed:"true",visible:true});
  await browser.evaluate('document.querySelector("[data-gc-rail-toggle]").click()');
  assert.equal(await browser.evaluate('document.querySelector(".gc-navigation-rail").dataset.gcCollapsed'),"false");

  // Layout-direction and enlarged-text stress: synthetic long destination labels,
  // true browser keyboard events and focus visibility inside local overflow.
  for(const pattern of ["top","segmented","inline","stacked","path","rail","viewport","window"]){
    const width=pattern==="rail"?820:390;
    const height=900;
    await browser.setViewport(width,height,{dark:true,reducedMotion:true});
    await browser.navigate(base+"/lab/navigation.html?pattern="+pattern+"&theme=dark&destination=recent");
    assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.navigationReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`),true);
    const stress=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const root=document.documentElement;
      root.dir="rtl";root.style.fontSize="200%";root.dataset.gcTransparency="reduce";
      const nav=[...document.querySelectorAll("nav")].find(n=>n.getBoundingClientRect().width>0);
      const links=[...nav.querySelectorAll("a")];
      for(const a of links){const label=a.querySelector("span")??a;label.textContent=label.textContent+" workspace";}
      const current=nav.querySelector('[aria-current="page"]');
      if(current&&!current.matches("a"))current.textContent+=" workspace";
      const r=nav.getBoundingClientRect();
      return {page:root.scrollWidth,viewport:root.clientWidth,left:r.left,right:r.right,
        dir:getComputedStyle(nav).direction,labels:links.map(a=>a.textContent),
        blur:getComputedStyle(nav).backdropFilter,selected:nav.querySelectorAll('[aria-current="page"]').length};
    })())`));
    assert.equal(stress.dir,"rtl");assert.equal(stress.selected,1);
    assert.ok(stress.page<=width+1&&stress.left>=-1&&stress.right<=width+1,JSON.stringify({pattern,stress}));
    await new Promise(r=>setTimeout(r,250));
    const blur=await browser.evaluate('[...document.querySelectorAll("nav")].filter(n=>n.getBoundingClientRect().width>0).map(n=>getComputedStyle(n).backdropFilter)');
    assert.deepEqual(blur,["none"],pattern+" reduced transparency");
    // Start on the first destination; Tab must reach each subsequent link.
    await browser.evaluate(`[...document.querySelectorAll("nav")].find(n=>n.getBoundingClientRect().width>0).querySelector("a").focus()`);
    const count=stress.labels.length;
    for(let i=0;i<count;i++){
      if(i)await browser.pressNavigationKey("Tab");
      const focus=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
        const nav=[...document.querySelectorAll("nav")].find(n=>n.getBoundingClientRect().width>0);
        const a=document.activeElement,r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();
        return {label:a.textContent,inside:nav.contains(a),visible:a.matches(":focus-visible"),
          left:r.left,right:r.right,navLeft:n.left,navRight:n.right,
          top:r.top,bottom:r.bottom,viewportHeight:innerHeight,
          width:r.width,height:r.height};
      })())`));
      assert.equal(focus.label,stress.labels[i],pattern+" Tab order");
      assert.ok(focus.inside&&focus.visible&&focus.width>=44&&focus.height>=44&&focus.left>=focus.navLeft-2&&focus.right<=focus.navRight+2&&focus.top>=-1&&focus.bottom<=focus.viewportHeight+1,JSON.stringify({pattern,focus}));
    }
    await browser.screenshot(join(directory,"gc-ui-nav-rtl-text-"+pattern+".png"));
    // Native Enter follows the focused real route (no synthetic click).
    const target=await browser.evaluate('document.activeElement.href');
    await browser.pressNavigationKey("Enter");
    let reached=false;
    for(let i=0;i<60&&!reached;i++){
      try {reached=await browser.evaluate("location.href==="+JSON.stringify(target)+" && document.body?.dataset.navigationReady===\"true\"");}catch{}
      if(!reached)await new Promise(r=>setTimeout(r,100));
    }
    assert.equal(reached,true,pattern+" Enter navigation");
  }

}
