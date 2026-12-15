import assert from "node:assert/strict";
export async function verifyKeylineAtlas({browser,base,screenshotDir,join}){
 for(const [width,dark] of [[1440,false],[390,true],[320,false]]){
  await browser.setViewport(width,844,{dark});
  await browser.navigate(base+"/lab/keyline.html");
  for(let i=0;i<80;i++){
   if(await browser.evaluate('document.querySelectorAll(".glyph").length===48'))break;
   await new Promise(r=>setTimeout(r,100));
  }
  if(screenshotDir&&width===1440){await new Promise(r=>setTimeout(r,300));await browser.screenshot(join(screenshotDir,"atlas-browse.png"));}
  const result=await browser.evaluate(`(()=>{
    const id=x=>document.getElementById(x), set=(x,v,event="change")=>{id(x).value=v;id(x).dispatchEvent(new Event(event,{bubbles:true}));};
    set("theme","${dark?"dark":"light"}");
    const initial={count:document.querySelectorAll(".glyph").length,total:id("status").textContent,overflow:document.documentElement.scrollWidth>innerWidth};
    id("next").click();const next=id("page").textContent,selected=id("selected").textContent,pressed=document.querySelector('.glyph[aria-pressed="true"]')?.dataset.name;
    set("search","credit card","input");
    const found=[...document.querySelectorAll(".glyph")].map(x=>x.dataset.name);
    document.querySelector('[data-name="credit-card"]').click();
    let variants=[];
    for(const corners of ["rounded","sharp"])for(const style of ["stroke","two-tone","duotone","fill"]){
     set("corners",corners);set("style",style);
     variants.push(id("snippet").value.includes("keyline-"+corners+"-"+style+".svg#keyline-credit-card"));
    }
    set("style","duotone");set("size","16");
    const small={actual:id("actual-preview").querySelector("svg").getAttribute("width"),detail:id("preview").querySelector("svg").getAttribute("width"),guidance:!id("size-guidance").hidden,copy:id("snippet").value.includes('width="16"'),overflow:document.documentElement.scrollWidth>innerWidth};
    set("style","stroke");const strokeClear=id("size-guidance").hidden;
    set("style","two-tone");set("size","20");const twentyWarn=!id("size-guidance").hidden;
    set("size","48");const pixels=document.querySelector(".glyph svg").getAttribute("width"),largeClear=id("size-guidance").hidden;
    set("search","nonexistentzzzz","input");const empty={count:document.querySelectorAll(".glyph").length,disabled:id("copy").disabled,guidanceHidden:id("size-guidance").hidden,previewCount:id("actual-preview").childElementCount};
    id("reset").click();const reset=id("page").textContent;
    set("search","credit card","input");set("style","two-tone");document.querySelector('[data-name="credit-card"]').click();
    window.scrollTo(0,0);
    return {initial,next,selected,pressed,found,variants,pixels,small,strokeClear,twentyWarn,largeClear,empty,reset,theme:document.documentElement.dataset.gcTheme};
  })()`);
  assert.equal(result.initial.count,48);assert.match(result.initial.total,/2,429/);assert.equal(result.initial.overflow,false);
  assert.equal(result.next,"2 / 51");assert.equal(result.selected,result.pressed);assert.ok(result.found.includes("credit-card"));
  assert.ok(result.variants.every(Boolean));assert.equal(result.pixels,"48");assert.deepEqual(result.empty,{count:0,disabled:true,guidanceHidden:true,previewCount:0});
  assert.deepEqual(result.small,{actual:"16",detail:"64",guidance:true,copy:true,overflow:false});assert.ok(result.strokeClear&&result.twentyWarn&&result.largeClear);
  assert.equal(result.reset,"1 / 51");assert.equal(result.theme,dark?"dark":"light");
  if(screenshotDir) {
   await new Promise(r=>setTimeout(r,300));
   await browser.screenshot(join(screenshotDir,"atlas-"+width+"-"+(dark?"dark":"light")+".png"));
   if(width===390){await browser.evaluate('document.getElementById("selected").scrollIntoView({block:"start"})');await browser.screenshot(join(screenshotDir,"atlas-mobile-inspector.png"));}
  }
  console.log("Glyph Atlas Chromium "+width+" "+(dark?"dark":"light")+": passed");
 }
}
