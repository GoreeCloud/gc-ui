import assert from "node:assert/strict";
export function comparisonState(){
 const get=id=>document.getElementById(id);
 const root=document.documentElement,sample=get("motion-sample");
 return {width:root.clientWidth,scroll:root.scrollWidth,
  summary:get("compare-summary").textContent,inspection:get("compare-inspection").textContent,
  dashed:!!get("compare-chart").querySelector('[stroke-dasharray="5 4"]'),
  legendHidden:get("compare-baseline-legend").hidden,
  baselineHidden:[...get("compare-values").rows].every(r=>r.cells[2].hidden),
  rows:[...get("compare-values").rows].map(r=>[Number(r.cells[1].textContent),Number(r.cells[2].textContent)]),
  motion:sample.dataset.motion,duration:getComputedStyle(sample).transitionDuration,
  reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,
  emphasis:get("motion-toggle").getAttribute("aria-pressed"),
  active:sample.dataset.active};
}
export function verifyComparison(s,{prior=false,compare=true,day=0,motion=false,reduced=false,active=false}={}){
 assert.ok(s.scroll<=s.width+1,"Comparison horizontal overflow");
 const a=prior?[9,13,17,14,19,22,18]:[12,18,16,24,20,28,26],b=prior?[12,18,16,24,20,28,26]:[9,13,17,14,19,22,18];
 const name=prior?"Previous":"Current",other=prior?"current":"previous";
 const signed=v=>v>0?"+"+v:String(v);
 assert.deepEqual(s.rows,a.map((v,i)=>[v,b[i]]));
 assert.equal(s.summary,name+": "+(prior?112:144)+(compare?"; "+other+": "+(prior?144:112)+"; difference: "+signed(prior?-32:32):"")+".");
 assert.equal(s.inspection,"Day "+(day+1)+": "+name.toLowerCase()+" "+a[day]+(compare?", "+other+" "+b[day]+", difference "+signed(a[day]-b[day]):"")+".");
 assert.equal(s.dashed,compare);assert.equal(s.legendHidden,!compare);assert.equal(s.baselineHidden,!compare);
 assert.equal(s.reduced,reduced);assert.equal(s.motion,String(motion&&!reduced));
 if(reduced||!motion)assert.ok(s.duration.split(",").every(v=>parseFloat(v)===0),"Motion disabled");
 else assert.ok(s.duration.split(",").some(v=>parseFloat(v)>0),"Expected optional motion");
 assert.equal(s.active,String(active));assert.equal(s.emphasis,String(active));
}
