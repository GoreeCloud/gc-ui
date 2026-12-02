import {summarize,nextReview} from "./workspace-craft-model.js";
const byId=id=>document.getElementById(id);
const root=document.documentElement;
const periods=[...document.querySelectorAll('input[name="period"]')];
const bars=[...byId("craft-bars").children];
const cells=[...byId("craft-values").querySelectorAll("td")];
function renderPeriod(period) {
  const {values,total,peak}=summarize(period);
  const label=period==="week"?"Current":"Previous";
  byId("craft-total").textContent=String(total);
  byId("craft-peak").textContent=String(peak);
  byId("craft-chart-caption").textContent="Checks by day · "+label.toLowerCase()+" period · scale 0–30";
  values.forEach((v,i)=>{
    bars[i].style.setProperty("--craft-height",(v/30*100)+"%");
    cells[i].textContent=String(v);
  });
  byId("craft-period-status").textContent=label+" period: "+total+" checks, peak "+peak+".";
}
for(const choice of periods)choice.addEventListener("change",()=>{if(choice.checked)renderPeriod(choice.value);});
let state="pending";
function renderReview(){
  const pending=state==="pending";
  byId("craft-review-state").textContent=pending?"Pending review":state==="approved"?"Demo approved":"Demo declined";
  byId("craft-queue").textContent=pending?"1":"0";
  byId("craft-approve").disabled=!pending;
  byId("craft-decline").disabled=!pending;
  byId("craft-reset").disabled=pending;
}
for(const [id,action] of [["craft-approve","approved"],["craft-decline","declined"],["craft-reset","reset"]]){
  byId(id).addEventListener("click",()=>{state=nextReview(state,action);renderReview();byId(action==="reset"?"craft-approve":"craft-reset").focus();});
}
byId("craft-dark").addEventListener("change",event=>{root.dataset.gcTheme=event.target.checked?"dark":"light";});
byId("craft-level").addEventListener("input",event=>{byId("craft-level-value").textContent=event.target.value+"%";});
renderPeriod(periods.find(choice=>choice.checked).value);
renderReview();
