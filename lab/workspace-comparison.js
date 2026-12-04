import {summarize} from "./workspace-craft-model.js";
import {renderComparison} from "../experimental/workspace/src/comparison.js";
const get=id=>document.getElementById(id);
const type=get("compare-type"),period=get("compare-period"),day=get("compare-day"),enabled=get("compare-enabled");
const signed=v=>v>0?"+"+v:String(v);
function refresh(){
 const current=period.value==="week",a=summarize(period.value),b=summarize(current?"prior":"week");
 const name=current?"Current":"Previous",other=current?"Previous":"Current";
 const result=renderComparison(get("compare-chart"),a.values,b.values,Number(day.value),{compare:enabled.checked,type:type.value});
 get("compare-primary-label").textContent=name+" (solid)";
 get("compare-baseline-label").textContent=other+" (dashed)";
 get("compare-baseline-legend").hidden=!enabled.checked;
 get("compare-primary-head").textContent=name;
 get("compare-baseline-head").textContent=other;
 get("compare-baseline-head").hidden=!enabled.checked;
 [...get("compare-values").rows].forEach((row,i)=>{
  row.cells[1].textContent=String(a.values[i]);row.cells[2].textContent=String(b.values[i]);row.cells[2].hidden=!enabled.checked;
 });
 get("compare-summary").textContent=name+": "+result.primary+(enabled.checked?"; "+other.toLowerCase()+": "+result.baseline+"; difference: "+signed(result.delta):"")+".";
 const d=result.daily;
 get("compare-inspection").textContent=d.label+": "+name.toLowerCase()+" "+d.primary+(enabled.checked?", "+other.toLowerCase()+" "+d.baseline+", difference "+signed(d.delta):"")+".";
}
for(const control of [type,period,day,enabled])control.addEventListener("change",refresh);
get("compare-dark").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.checked?"dark":"light");
const motion=get("motion-enabled"),sample=get("motion-sample"),toggle=get("motion-toggle");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function refreshMotion(){
 sample.dataset.motion=String(motion.checked&&!reduced.matches);
 get("motion-status").textContent=reduced.matches?"System reduced motion is active.":motion.checked?"Token-driven transition enabled.":"Motion disabled.";
}
motion.addEventListener("change",refreshMotion);
reduced.addEventListener("change",refreshMotion);
toggle.addEventListener("click",()=>{
 const active=toggle.getAttribute("aria-pressed")!=="true";
 toggle.setAttribute("aria-pressed",String(active));sample.dataset.active=String(active);
});
refresh();refreshMotion();
