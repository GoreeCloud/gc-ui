import assert from "node:assert/strict";
/** Shapes, comparison, gaps, day choice and layout in the sample chart. */
export async function verifyCharts({browser,base}){
 for(const width of [320,390,1200])for(const theme of ["light","dark"]){
  await browser.setViewport(width,900);await browser.navigate(base+"/lab/charts.html");
  assert.equal(await browser.evaluate("(async()=>{for(let i=0;i<60&&!document.querySelector('#ch-plot .ch-line');i++)await new Promise(r=>setTimeout(r,50));return document.querySelectorAll('#ch-plot .ch-line').length})()"),1);
  const s=JSON.parse(await browser.evaluate(`(()=>{
   const $=id=>document.getElementById("ch-"+id),q=s=>document.querySelectorAll("#ch-plot "+s).length,out={};
   const set=(id,v)=>{const e=$(id);if(typeof v==="boolean")e.checked=v;else e.value=v;e.dispatchEvent(new Event(id==="day"?"input":"change",{bubbles:true}));};
   set("theme","${theme}");
   out.start=$("reading").textContent.startsWith("Sunday, December 20: 64 minutes")&&q(".ch-before")===2&&q(".ch-ring")===1;
   set("day","0");out.day=$("reading").textContent.startsWith("Monday, December 14: 45")||$("reading").textContent;
   out.spoken=$("day").getAttribute("aria-valuetext")===$("reading").textContent;
   const r=$("plot").getBoundingClientRect();$("plot").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,clientX:r.right-10,clientY:r.top+50}));
   out.pointer=$("day").value==="6";
   set("shape","columns");out.columns=q(".ch-column")===7&&q(".ch-before")===6&&q(".ch-line")===0;
   set("compare",false);out.alone=q(".ch-before")===0&&$("legend").hidden&&$("change").hidden&&document.querySelectorAll("#ch-values tr:first-child td").length===1;
   set("days","30");out.month=q(".ch-column")===29&&$("note").textContent.startsWith("1 day has no reading")&&$("values").rows.length===30;
   set("shape","area");set("compare",true);out.gap=q(".ch-line")===2&&q(".ch-fill")===2&&$("note").textContent.startsWith("2 days");
   set("day","19");out.none=$("reading").textContent.endsWith(": no reading")&&q(".ch-ring")===0;
   const guide=document.querySelector('#ch-plot .ch-guide').getBoundingClientRect().left,sl=$("day").getBoundingClientRect();out.aligned=Math.abs(sl.left+8+(sl.width-16)*19/29-guide)<2;
   const p=$("plot").getBoundingClientRect(),texts=[...document.querySelectorAll("#ch-plot text")].map(t=>t.getBoundingClientRect());
   out.inside=texts.every(t=>t.left>=p.left-1&&t.right<=p.right+1&&t.bottom<=p.bottom+1);
   const row=texts.filter(t=>t.top>p.bottom-28&&t.left>p.left+30).sort((a,b)=>a.left-b.left);out.apart=row.every((t,i)=>!i||t.left>=row[i-1].right+2);
   document.querySelector("details").open=true;
   out.fits=document.documentElement.scrollWidth<=innerWidth+1;return JSON.stringify(out);
  })()`));
  assert.ok(Object.values(s).every(v=>v===true),width+" "+theme+" "+JSON.stringify(s));
 }
 console.log("Charts: 6 layout and appearance cases, three shapes, comparison, gaps and day choice passed");
}
