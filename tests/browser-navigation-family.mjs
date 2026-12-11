import assert from "node:assert/strict";
export async function verifyNavigationFamily({browser,base,directory,join}) {
  for(const [width,height,theme,forcedColors] of [[1440,900,"light",false],[390,844,"dark",false],[320,760,"light",true]]){
    await browser.setViewport(width,height,{dark:theme==="dark",forcedColors,reducedMotion:true});
    for(const pattern of ["top","segmented","inline","stacked","path","rail","viewport"]){
      await browser.navigate(base+"/lab/navigation.html?pattern="+pattern+"&theme="+theme+"&destination=recent");
      const ready=await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(document.body.dataset.navigationReady)return true;await new Promise(r=>setTimeout(r,50));}return false})()`);
      assert.equal(ready,true,pattern);
      const state=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{const navs=[...document.querySelectorAll("nav")].filter(n=>n.getBoundingClientRect().width>0);const nav=navs[0], rect=nav.getBoundingClientRect();return {count:navs.length, current:nav.querySelector('[aria-current="page"]')?.textContent, width:document.documentElement.scrollWidth, left:rect.left,right:rect.right,radius:parseFloat(getComputedStyle(nav).borderRadius),targets:[...nav.querySelectorAll('a')].map(a=>a.getBoundingClientRect().height),heading:document.querySelector('#destination').textContent};})())`));
      assert.equal(state.count,1,pattern);
      assert.equal(state.current,"Recent",pattern);
      assert.equal(state.heading,"Recent",pattern);
      assert.ok(state.width<=width+1 && state.left>=0 && state.right<=width+1,JSON.stringify({pattern,width,state}));
      assert.ok(state.targets.every(h=>h>=44),JSON.stringify({pattern,width,state}));
      if(pattern!=="rail")assert.ok(state.radius>0,pattern);
      await new Promise(r=>setTimeout(r,250));
      if(!forcedColors)await browser.screenshot(join(directory,"gc-nav-"+pattern+"-"+width+".png"));
      await browser.evaluate(`[...document.querySelectorAll("nav a")].find(a=>a.getBoundingClientRect().width>0&&a.textContent==="Files").click()`);
      let changed=false;
      for(let i=0;i<60&&!changed;i++){
        try { changed=await browser.evaluate('document.body?.dataset.navigationReady==="true" && document.querySelector("#destination")?.textContent==="Files"'); } catch { /* document context can change during native navigation */ }
        if(!changed)await new Promise(r=>setTimeout(r,100));
      }
      assert.equal(changed,true,pattern+" link should navigate");
    }
  }
}
