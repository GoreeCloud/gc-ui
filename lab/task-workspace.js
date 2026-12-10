// Synthetic reference only; no actual Tasks or Plane connection.
import {createWorkspaceLayoutPolicy} from "./adaptive-workspace-layout.js";
const $=id=>document.getElementById(id);
const items=[
 {id:"garden",project:"home",title:"Plan spring garden",description:"Sketch the garden beds and choose seeds for the next planting session.",priority:"Normal",done:false},
 {id:"pantry",project:"home",title:"Organize pantry",description:"Check supplies and group ingredients by category.",priority:"High",done:false},
 {id:"library",project:"home",title:"Return library books",description:"Place the books by the door for the next visit.",priority:"Normal",done:true},
 {id:"notes",project:"learning",title:"Review study notes",description:"Summarize the most useful ideas from the last study session.",priority:"Normal",done:false},
 {id:"practice",project:"learning",title:"Practice keyboard shortcuts",description:"Try three shortcuts and record which ones save time.",priority:"Low",done:false}
];
const names=Object.freeze({home:"Home",learning:"Learning"});
const saved={home:{query:"",filter:"all",id:"garden"},learning:{query:"",filter:"all",id:"notes"}};
const policy=createWorkspaceLayoutPolicy({limits:{nav:[160,200,300],list:[220,300,480]},readerMin:400,divider:16});
const preferred=Object.freeze({nav:200,list:300});
const shell=$("tw-workspace"),nav=$("tw-nav"),list=$("tw-list"),detail=$("tw-detail"),picker=$("tw-project-picker"),rows=$("tw-items"),title=$("tw-title");
let project="home",view="list",mode="compact";
const state=()=>saved[project];
const result=()=>items.filter(item=>item.project===project&&(state().filter==="all"||(state().filter==="done")===item.done)&&item.title.toLowerCase().includes(state().query.trim().toLowerCase()));
const chosen=()=>result().find(item=>item.id===state().id);
const selectedRow=()=>rows.querySelector('[aria-pressed="true"]');
function renderDetail(){
 const item=chosen();
 title.textContent=item?item.title:"Task details";
 $("tw-content").hidden=!item;$("tw-no-selection").hidden=!!item;
 if(!item)return;
 $("tw-state").textContent=item.done?"Completed":"Open";
 $("tw-description").textContent=item.description;
 $("tw-task-project").textContent=names[project];
 $("tw-priority").textContent=item.priority;
 $("tw-complete").textContent=item.done?"Reopen task":"Mark complete";
}
function renderList(){
 const visible=result();
 $("tw-list-title").textContent=names[project];$("tw-count").textContent=visible.length+" of "+items.filter(item=>item.project===project).length+" tasks";
 $("tw-empty").hidden=visible.length!==0;
 rows.replaceChildren(...visible.map(item=>{
  const li=document.createElement("li"),button=document.createElement("button"),label=document.createElement("strong"),meta=document.createElement("span");
  button.type="button";button.className="gc-button gc-button--quiet gc-compose-row-action";button.dataset.task=item.id;button.dataset.done=String(item.done);button.setAttribute("aria-pressed",String(item.id===state().id));
  label.textContent=item.title;meta.className="gc-support";meta.textContent=(item.done?"Completed":"Open")+" · "+item.priority+" priority";button.append(label,meta);li.append(button);return li;
 }));
 renderDetail();
}
function layout(preserveFocus=true){
 const active=document.activeElement;
 const geometry=policy.resolve({inlineSize:shell.clientWidth,requestedMode:"three",preferred});
 const prior=mode;mode=geometry.mode;
 if(preserveFocus&&prior!=="compact"&&mode==="compact"){
  if(list.contains(active))view="list";
  else if(detail.contains(active)&&chosen())view="detail";
 }
 if(!chosen())view="list";
 shell.dataset.layout=mode;shell.style.setProperty("--tw-nav",geometry.values.nav+"px");shell.style.setProperty("--tw-list",geometry.values.list+"px");
 nav.hidden=!geometry.showNav;picker.hidden=geometry.showNav;
 list.hidden=!geometry.showSplit&&view==="detail";detail.hidden=!geometry.showSplit&&view==="list";
 $("tw-back").hidden=geometry.showSplit;
 if(!preserveFocus)return;
 if(nav.contains(active)&&nav.hidden)$("tw-project").focus();
 else if(picker.contains(active)&&picker.hidden)nav.querySelector('[aria-pressed="true"]').focus();
 else if(active===$("tw-back")&&$("tw-back").hidden)title.focus();
 else if(active.closest?.("[hidden]"))(list.hidden?title:$("tw-list-title")).focus();
}
function chooseProject(id){
 if(!Object.hasOwn(names,id))return;
 project=id;view="list";$("tw-project").value=id;$("tw-search").value=state().query;$("tw-filter").value=state().filter;
 for(const button of nav.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.project===id));
 renderList();layout(false);$("tw-status").textContent="";
}
$("tw-project").addEventListener("change",()=>chooseProject($("tw-project").value));
nav.addEventListener("click",e=>{const button=e.target.closest("button[data-project]");if(button)chooseProject(button.dataset.project);});
function filter(){
 state().query=$("tw-search").value;state().filter=$("tw-filter").value;
 if(!chosen())view="list";
 renderList();layout(false);
}
$("tw-search").addEventListener("input",filter);$("tw-filter").addEventListener("change",filter);
rows.addEventListener("click",e=>{
 const button=e.target.closest("button[data-task]");if(!button||!result().some(item=>item.id===button.dataset.task))return;
 state().id=button.dataset.task;view="detail";
 for(const row of rows.querySelectorAll("button"))row.setAttribute("aria-pressed",String(row.dataset.task===state().id));
 renderDetail();layout(false);if(mode==="compact")title.focus();
});
$("tw-back").addEventListener("click",()=>{view="list";layout(false);(selectedRow()||$("tw-list-title")).focus();});
$("tw-complete").addEventListener("click",()=>{
 const item=chosen();if(detail.hidden||!item)return;
 item.done=!item.done;
 $("tw-status").textContent=item.title+(item.done?" completed.":" reopened.");
 renderList();layout(false);
 if(!chosen())$("tw-list-title").focus();
});
$("tw-theme").addEventListener("change",e=>{if(["light","dark","auto"].includes(e.target.value))document.documentElement.dataset.gcTheme=e.target.value;});
let observed=-1,frame=0;
new ResizeObserver(()=>{const size=shell.clientWidth;if(size===observed)return;observed=size;if(frame)return;frame=requestAnimationFrame(()=>{frame=0;layout();});}).observe(shell);
chooseProject(project);
