import assert from "node:assert/strict";
/** Real Tab input: every sort control and its column scroll fully into a narrow table. */
export async function verifyTableFocusReveal({browser,base}){
 for(const [width,dir] of [[320,"ltr"],[390,"rtl"]]){
  await browser.setViewport(width,844);await browser.navigate(base+"/lab/");
  const setup=await browser.evaluate(`(async()=>{document.documentElement.dir=${JSON.stringify(dir)};
   for(let i=0;i<60&&!document.querySelector("#demo-sort-table th button");i++)await new Promise(r=>setTimeout(r,50));
   const wrap=document.querySelector("#demo-sort-table").closest(".gc-table-wrap");wrap.scrollIntoView({block:"center",behavior:"instant"});
   document.querySelector("#demo-sort-table th button").focus();return {buttons:document.querySelectorAll("#demo-sort-table th button").length,overflows:wrap.scrollWidth>wrap.clientWidth};})()`);
  assert.equal(setup.overflows,true,"the fixture table must need scrolling at "+width);
  for(let i=0;i<setup.buttons;i++){
   if(i)await browser.pressFamilyKey("Tab");
   const seen=await browser.evaluate(`(async()=>{const button=document.querySelectorAll("#demo-sort-table th button")[${i}],wrap=button.closest(".gc-table-wrap");
    for(let n=0;n<40;n++){const b=wrap.getBoundingClientRect(),left=b.left+wrap.clientLeft,right=left+wrap.clientWidth,r=button.getBoundingClientRect(),c=button.closest("th").getBoundingClientRect();
     if(button===document.activeElement&&r.left>=left-1&&r.right<=right+1&&(c.width>wrap.clientWidth||c.left>=left-1&&c.right<=right+1))return true;await new Promise(r=>setTimeout(r,25));}return false;})()`);
   assert.equal(seen,true,"sort control "+i+" stays clipped at "+width+" "+dir);
  }
  assert.equal(await browser.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),true);
 }
 console.log("Table focus: every sort control scrolls fully into view at 320 ltr and 390 rtl");
}
