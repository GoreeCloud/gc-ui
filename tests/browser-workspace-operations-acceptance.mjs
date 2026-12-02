import assert from "node:assert/strict";
export function operationsState(){
 const get=id=>document.getElementById(id);
 const root=document.documentElement;
 return {width:root.clientWidth,scroll:root.scrollWidth,
  type:get("ops-chart-type").value,caption:get("ops-chart-caption").textContent,
  chartShapes:get("ops-chart").children.length,
  values:[...get("ops-chart-values").querySelectorAll("td")].map(el=>Number(el.textContent)),
  state:get("ops-feedback").querySelector("[data-gc-async-state]")?.dataset.gcAsyncState,
  retry:get("ops-retry").disabled,
  trace:get("ops-trace-state").textContent,
  receipt:get("ops-receipt").textContent,
  progress:get("ops-progress").querySelector("progress")?.getAttribute("value"),
  active:[...get("ops-actions").querySelectorAll("button:not(:disabled)")].map(el=>el.dataset.action),
  history:[...get("ops-trace-log").children].map(el=>el.textContent)};
}
export function verifyOperations(s,{type="line",prior=false,state="ready",trace="Awaiting review",complete=false}={}){
 assert.ok(s.scroll<=s.width+1,"Operations horizontal overflow");
 assert.equal(s.type,type);assert.ok(s.chartShapes>0,"Missing SVG shapes");
 assert.deepEqual(s.values,prior?[9,13,17,14,19,22,18]:[12,18,16,24,20,28,26]);
 assert.ok(s.caption.includes(prior?"112":"144"),"Chart caption total differs");
 assert.equal(s.state,state);assert.equal(s.retry,!["error","offline","timed-out"].includes(state));
 assert.equal(s.trace,trace);assert.equal(s.progress,complete?"1":null);
 assert.equal(s.receipt,complete?"Synthetic receipt: synthetic-completion":"No completion receipt.");
}
