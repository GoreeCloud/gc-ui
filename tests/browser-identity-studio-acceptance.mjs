import assert from "node:assert/strict";
export async function verifyIdentityStudio({browser,base,directory,join}){
 for(const [width,dark] of [[1440,false],[390,true],[320,false]]){
  await browser.setViewport(width,900,{dark});
  await browser.navigate(base+"/lab/identity-studio.html");
  const result=await browser.evaluate(`(async()=>{
    const id=x=>document.getElementById(x), change=(x,v)=>{id(x).value=v;id(x).dispatchEvent(new Event("change",{bubbles:true}));};
    const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,40));}return false;};
    const ready=await wait(()=>id("hash-a").textContent.length>60&&id("hash-b").textContent.length>60&&id("image-a").naturalWidth>0&&id("image-b").naturalWidth>0);
    change("theme","${dark?"dark":"light"}");
    const initial={ready,overflow:document.documentElement.scrollWidth>innerWidth,small:[...id("sizes-a").querySelectorAll("img")].map(x=>x.width),criteria:id("criteria").querySelectorAll("select").length};
    change("background","ink");change("mask","circle");change("mode","silhouette");id("grid").click();
    const styles={mask:getComputedStyle(id("image-a")).clipPath,filter:getComputedStyle(id("image-a")).filter,guides:getComputedStyle(document.querySelector(".guides")).display};
    id("reviewer").value="Test reviewer";id("reviewer").dispatchEvent(new Event("input"));change("score-purpose","3");const exportEnabled=!id("export").disabled;
    const originalCreate=URL.createObjectURL,originalClick=HTMLAnchorElement.prototype.click;let exportRecord=null;
    URL.createObjectURL=function(blob){if(blob.type==="application/json")void blob.text().then(t=>{exportRecord=JSON.parse(t);});return originalCreate.call(URL,blob);};
    HTMLAnchorElement.prototype.click=function(){if(!this.download)return originalClick.call(this);};
    id("export").click();const exported=await wait(()=>exportRecord!==null);
    URL.createObjectURL=originalCreate;HTMLAnchorElement.prototype.click=originalClick;
    const draftValid=exported&&exportRecord.kind==="identity-review-draft"&&exportRecord.disposition==="not-adequately-audited"&&exportRecord.asset.sha256.length===64&&exportRecord.observations[0].score===3;

    const transfer=new DataTransfer();transfer.items.add(new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="35" fill="#2468ab"/></svg>'],"fixture.svg",{type:"image/svg+xml"}));id("file-a").files=transfer.files;id("file-a").dispatchEvent(new Event("change"));
    const loaded=await wait(()=>id("name-a").textContent==="fixture.svg"&&id("image-a").naturalWidth>0);const cleared=id("score-purpose").value==="";
    const bad=new DataTransfer();bad.items.add(new File(["not an svg"],"invalid.svg"));id("file-a").files=bad.files;id("file-a").dispatchEvent(new Event("change"));const rejected=await wait(()=>id("status").textContent.startsWith("File not loaded:"));const preserved=id("name-a").textContent==="fixture.svg";
    id("reset").click();const reset=await wait(()=>id("hash-a").textContent.length>60&&id("name-a").textContent==="Approved GC UI symbol"&&id("image-a").naturalWidth>0);
    change("background","${dark?"ink":"paper"}");window.scrollTo(0,0);
    return {initial,styles,exportEnabled,draftValid,loaded,cleared,rejected,preserved,reset,exportDisabled:id("export").disabled,overflow:document.documentElement.scrollWidth>innerWidth};
  })()`);
  assert.deepEqual(result.initial,{ready:true,overflow:false,small:[16,24,32,48,64],criteria:8});
  assert.match(result.styles.mask,/circle/);assert.match(result.styles.filter,/brightness/);assert.equal(result.styles.guides,"none");
  for(const k of ["exportEnabled","draftValid","loaded","cleared","rejected","preserved","reset","exportDisabled"])assert.equal(result[k],true,k);
  assert.equal(result.overflow,false);
  await browser.screenshot(join(directory,"gc-ui-identity-studio-"+width+"-"+(dark?"dark":"light")+".png"));
  console.log("Identity Studio Chromium "+width+": pinned references, local file, invalid file, review reset, optical modes and responsive rendering passed");
 }
}
