import {summarize} from "./workspace-craft-model.js";
import {renderChart} from "../experimental/workspace/src/charts.js";
import {operationFeedback,traceTransition,availableActions,traceProgress} from "./craft-operations.js";
import {beginReceipt,applyReceipt} from "../experimental/workspace/src/receipts.js";
const get=id=>document.getElementById(id);
const chart=get("ops-chart"),kind=get("ops-chart-type"),period=get("ops-period");
const cells=[...get("ops-chart-values").querySelectorAll("td")];
function refreshChart(){
 const {values,total,peak}=summarize(period.value);
 renderChart(chart,kind.value,values);
 const label=period.value==="week"?"Current":"Previous";
 cells.forEach((cell,i)=>cell.textContent=String(values[i]));
 get("ops-chart-caption").textContent=label+" period · "+total+" of 210 possible checks";
 get("ops-chart-status").textContent=total+" checks of 210; peak "+peak+".";
}
for(const control of [kind,period])control.addEventListener("change",refreshChart);
const stateSelect=get("ops-state"),retry=get("ops-retry");
function refreshFeedback(){
 get("ops-feedback").replaceChildren(operationFeedback(stateSelect.value));
 retry.disabled=!["error","offline","timed-out"].includes(stateSelect.value);
}
stateSelect.addEventListener("change",refreshFeedback);
retry.addEventListener("click",()=>{stateSelect.value="loading";refreshFeedback();stateSelect.focus();});
const traceLabels={review:"Awaiting review",approved:"Approved — not started",running:"Demo running",complete:"Demo completion confirmed",declined:"Declined",failed:"Demo failed",cancelled:"Cancelled"};
const actions=[...get("ops-actions").querySelectorAll("button")];
let trace="review";
let receipt=beginReceipt("synthetic-operation");
function refreshTrace(){
 get("ops-trace-state").textContent=traceLabels[trace];
 get("ops-progress").replaceChildren(traceProgress(trace));
 const enabled=availableActions(trace);
 actions.forEach(button=>button.disabled=!enabled.includes(button.dataset.action));
}
for(const button of actions)button.addEventListener("click",()=>{
 trace=traceTransition(trace,button.dataset.action);
 if(button.dataset.action==="reset")receipt=beginReceipt("synthetic-operation");
 else receipt=applyReceipt(receipt,{operationId:receipt.operationId,revision:receipt.revision+1,state:trace,
  ...(trace==="complete"?{evidenceId:"synthetic-completion"}:{})});
 get("ops-receipt").textContent=receipt.evidenceId?"Synthetic receipt: "+receipt.evidenceId:"No completion receipt.";
 const log=get("ops-trace-log");
 if(button.dataset.action==="reset")log.replaceChildren();
 const item=document.createElement("li");item.textContent=traceLabels[trace];log.append(item);
 refreshTrace();actions.find(b=>!b.disabled)?.focus();
});
get("ops-dark").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.checked?"dark":"light");
refreshChart();refreshFeedback();refreshTrace();
