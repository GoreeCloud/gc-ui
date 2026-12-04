import { markWorkspaceChanged } from "./workspace-shell.js";
import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id);
const tasks=[
  {id:1,title:"Return the library books",group:"next",done:false},
  {id:2,title:"Pick up ingredients for dinner",group:"next",done:false},
  {id:3,title:"Review the weekend itinerary",group:"next",done:false},
  {id:4,title:"Organize the photo archive",group:"later",done:false},
  {id:5,title:"Make a reading list",group:"later",done:false},
  {id:6,title:"Water the plants",group:"next",done:true}
];
let nextId=7;
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
function render(focusId=null,kind="check"){
  for(const group of ["next","later","done"]){
    const entries=tasks.filter(t=>group==="done"?t.done:!t.done&&t.group===group);
    const list=$(group+"-list");
    list.replaceChildren(...entries.map(t=>{
      const li=document.createElement("li"),label=document.createElement("label"),check=document.createElement("input"),name=document.createElement("span"),indicator=document.createElement("span"),move=document.createElement("button");
      label.className="task-row";check.type="checkbox";check.checked=t.done;check.dataset.taskId=t.id;name.textContent=t.title;
      indicator.className="task-check-face";indicator.setAttribute("aria-hidden","true");const glyph=document.createElement("gc-icon");glyph.setAttribute("name","check");glyph.setAttribute("size","16");indicator.append(glyph);name.className="task-name";label.append(check,indicator,name);li.append(label);
      if(!t.done){move.type="button";move.className="gc-button gc-button--quiet";move.dataset.moveId=t.id;move.textContent=t.group==="next"?"Later":"Next up";move.setAttribute("aria-label","Move "+t.title+" to "+move.textContent);move.title=move.getAttribute("aria-label");const arrow=document.createElement("gc-icon");arrow.setAttribute("name",t.group==="next"?"arrowRight":"arrowLeft");arrow.setAttribute("size","16");move.append(arrow);li.append(move);}
      return li;
    }));
    $(group+"-count").textContent=String(entries.length);$(group+"-empty").hidden=entries.length!==0;
  }
  const completed=tasks.filter(t=>t.done).length;
  $("task-progress").max=Math.max(1,tasks.length);$("task-progress").value=completed;
  $("task-progress-label").textContent=completed+" of "+tasks.length+" completed";
  if(focusId!==null){
    const target=document.querySelector(`[data-${kind==="move"?"move":"task"}-id="${focusId}"]`);
    if(target?.closest("details"))target.closest("details").open=true;
    target?.focus();
  }
}
document.querySelector(".task-sheet").addEventListener("change",e=>{
  if(!e.target.matches("input[data-task-id]"))return;
  const task=tasks.find(t=>t.id===Number(e.target.dataset.taskId));if(!task)return;
  markWorkspaceChanged();task.done=e.target.checked;
  $("task-status").textContent=task.done?"Completed: "+task.title:"Restored: "+task.title;
  render(task.id);
});
document.querySelector(".task-sheet").addEventListener("click",e=>{
  const b=e.target.closest("button[data-move-id]");if(!b)return;
  const task=tasks.find(t=>t.id===Number(b.dataset.moveId));if(!task)return;
  markWorkspaceChanged();task.group=task.group==="next"?"later":"next";$("task-status").textContent="Moved to "+(task.group==="next"?"Next up":"Later")+": "+task.title;render(task.id,"move");
});
const input=$("task-title");
input.addEventListener("input",()=>{input.setCustomValidity("");if(input.value.trim())markWorkspaceChanged();});
$("add-task").addEventListener("submit",e=>{
  e.preventDefault();const name=input.value.trim();if(!name){input.setCustomValidity("Enter a task.");input.reportValidity();return;}
  markWorkspaceChanged();tasks.push({id:nextId++,title:name,group:$("task-group").value,done:false});input.value="";$("task-status").textContent="Added: "+name;render();input.focus();
});
render();
