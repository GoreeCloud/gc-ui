import assert from "node:assert/strict";
export function workspaceState(){
  const get=id=>document.getElementById(id);
  const root=document.documentElement;
  const bars=[...get("craft-bars").children];
  return {theme:root.dataset.gcTheme,scroll:root.scrollWidth,width:root.clientWidth,
    total:get("craft-total").textContent,peak:get("craft-peak").textContent,
    queue:get("craft-queue").textContent,review:get("craft-review-state").textContent,
    level:get("craft-level-value").textContent,
    values:[...get("craft-values").querySelectorAll("td")].map(el=>Number(el.textContent)),
    bars:bars.map(el=>parseFloat(el.style.getPropertyValue("--craft-height"))),
    motion:getComputedStyle(bars[0]).transitionDuration,
    reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,
    focused:document.activeElement.id,
    disabled:[get("craft-approve").disabled,get("craft-decline").disabled,get("craft-reset").disabled]};
}
export function verifyWorkspace(state,{prior=false,theme="light",review="pending",level="40%",reduced=false}={}){
  assert.equal(state.theme,theme);
  assert.ok(state.scroll<=state.width+1,"Workspace horizontal overflow");
  assert.equal(state.total,prior?"112":"144");
  assert.equal(state.peak,prior?"22":"28");
  assert.deepEqual(state.values,prior?[9,13,17,14,19,22,18]:[12,18,16,24,20,28,26]);
  state.values.forEach((v,i)=>assert.ok(Math.abs(state.bars[i]-v/30*100)<.001,"Chart differs from table"));
  assert.equal(state.queue,review==="pending"?"1":"0");
  assert.equal(state.review,review==="pending"?"Pending review":"Demo "+review);
  assert.deepEqual(state.disabled,review==="pending"?[false,false,true]:[true,true,false]);
  assert.equal(state.level,level);
  if(reduced){ assert.equal(state.reduced,true,"Reduced-motion media was not active"); assert.ok(state.motion.split(",").every(v=>parseFloat(v)===0),"Motion preference ignored: "+state.motion); }
}
