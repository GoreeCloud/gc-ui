import assert from "node:assert/strict";
export async function verifyIdentityAtlas({browser,base,directory,join}){
 for(const [width,dark] of [[1440,false],[390,true],[320,false]]){
  await browser.setViewport(width,900,{dark});
  await browser.navigate(base+"/lab/identity-atlas.html");
  const result=await browser.evaluate(`(async()=>{
   const id=x=>document.getElementById(x), change=(x,v,event="change")=>{id(x).value=v;id(x).dispatchEvent(new Event(event,{bubbles:true}));};
   const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
   const ready=await wait(()=>id("count").textContent==="21");
   change("theme","${dark?"dark":"light"}");
   const initial={ready,count:id("products").querySelectorAll("button").length,totals:["count","passed","flagged","missing"].map(x=>id(x).textContent),overflow:document.documentElement.scrollWidth>innerWidth};
   change("filter","review-required");const flagged=id("products").querySelectorAll("button").length;
   change("filter","not-found");const missing=id("detail-title").textContent;
   change("filter","all");change("search","doesnotexist","input");const empty=id("products").children.length===0&&id("preview-section").hidden;
   change("search","gc-ui","input");const selected=id("detail-title").textContent;
   const source=id("source-link").href;
   const fixture=await (await fetch("../assets/identity/app-icon.svg")).arrayBuffer();
   const upload=bytes=>{const t=new DataTransfer();t.items.add(new File([bytes],"test.svg",{type:"image/svg+xml"}));id("file").files=t.files;id("file").dispatchEvent(new Event("change"));};
   const bad=new Uint8Array(fixture.slice(0));bad[0]^=1;upload(bad);
   const rejected=await wait(()=>id("verify").textContent.includes("SHA-256 does not match"));
   upload(fixture);const verified=await wait(()=>!id("preview").hidden&&id("art").naturalWidth>0);const verifiedFits=document.documentElement.scrollWidth<=innerWidth;
   id("jump-inspector").click();const jumpFocus=document.activeElement.id==="detail-title";id("back-inventory").click();const backFocus=document.activeElement.id==="inventory-title";
   change("asset",id("asset").options[1].value);const cleared=id("preview").hidden;
   change("search","","input");change("filter","review-required");window.scrollTo(0,0);
   return {initial,flagged,missing,empty,selected,source,rejected,verified,verifiedFits,cleared,jumpFocus,backFocus,overflow:document.documentElement.scrollWidth>innerWidth};
  })()`);
  assert.deepEqual(result.initial,{ready:true,count:21,totals:["21","12","7","2"],overflow:false});
  assert.equal(result.flagged,7);assert.equal(result.missing,"browser");assert.equal(result.selected,"gc-ui");
  assert.match(result.source,/cd114429fab6021a841525f7ac7119da18a43bf3\/products\/gc-ui$/);
  for(const k of ["empty","rejected","verified","verifiedFits","cleared","jumpFocus","backFocus"])assert.equal(result[k],true,k);
  assert.equal(result.overflow,false);
  await browser.screenshot(join(directory,"gc-ui-identity-atlas-"+width+"-"+(dark?"dark":"light")+".png"));
  await browser.evaluate('document.getElementById("detail-title").scrollIntoView({block:"start"})');
  await browser.screenshot(join(directory,"gc-ui-identity-atlas-inspector-"+width+".png"));
  console.log("Identity Atlas Chromium "+width+": snapshot, filtering, exact link, hash rejection, verified image and responsive layout passed");
 }
}
