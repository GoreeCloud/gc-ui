// Date-only, synthetic schedule. No calendar credentials, sync or location.
import {parseDay,shiftDays,shiftMonth,monthCells,weekEdge} from "./calendar-dates.js";
const $=id=>document.getElementById(id);
const min="2026-01-01",max="2027-12-31",sample="2026-12-10",clamp=d=>d<min?min:d>max?max:d;
const dateLabel=new Intl.DateTimeFormat("en-US",{dateStyle:"full",timeZone:"UTC"}),monthLabel=new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
const events=Object.freeze([
 {id:"notes",day:"2026-12-10",time:"09:00",title:"Review notes",description:"Review fictional study notes."},
 {id:"garden",day:"2026-12-10",time:"14:30",title:"Garden planning",description:"Sketch a sample planting plan."},
 {id:"library",day:"2026-12-14",time:"All day",title:"Library visit",description:"A sample all-day event."},
 {id:"workshop",day:"2026-12-19",time:"11:00",title:"Creative workshop",description:"Practice drawing with original artwork."},
 {id:"newyear",day:"2027-01-04",time:"10:00",title:"Planning session",description:"Review the fictional new-year plan."}
]);
let selected=sample,scope="day",active=null;
const grid=$("ca-grid"),section=$("ca-grid-section"),workspace=$("ca-workspace"),date=$("ca-date");
const filtered=()=>events.filter(e=>scope==="day"?e.day===selected:e.day.slice(0,7)===selected.slice(0,7));
function closeDetail(restore=false){const id=active;active=null;$("ca-detail").hidden=true;for(const b of $("ca-events").querySelectorAll("button"))b.setAttribute("aria-pressed","false");if(restore&&id)($("ca-events").querySelector('[data-event="'+id+'"]')||$("ca-agenda-title")).focus();}
function renderAgenda(){
 const items=filtered();$("ca-agenda-title").textContent=scope==="day"?dateLabel.format(parseDay(selected)):monthLabel.format(parseDay(selected))+" agenda";
 $("ca-count").textContent=items.length+" event"+(items.length===1?"":"s");$("ca-empty").hidden=items.length!==0;
 $("ca-events").replaceChildren(...items.map(e=>{
 const li=document.createElement("li"),b=document.createElement("button"),copy=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("span");
 b.type="button";b.className="gc-button gc-button--quiet gc-compose-row-action";b.dataset.event=e.id;b.setAttribute("aria-pressed","false");copy.className="ca-event-copy";title.textContent=e.title;meta.className="gc-support";meta.textContent=(scope==="month"?e.day+" · ":"")+e.time;copy.append(title,meta);b.append(copy);li.append(b);return li;
 }));closeDetail();
}
function render(focusDay=false){
 date.value=selected;$("ca-month").textContent=monthLabel.format(parseDay(selected));
 $("ca-prev").setAttribute("aria-disabled",String(selected.slice(0,7)===min.slice(0,7)));$("ca-next").setAttribute("aria-disabled",String(selected.slice(0,7)===max.slice(0,7)));
 const cells=monthCells(selected),rows=[];
 for(let i=0;i<cells.length;i+=7){
 const tr=document.createElement("tr");
 for(const day of cells.slice(i,i+7)){
 const td=document.createElement("td");
 if(day){const b=document.createElement("button"),n=document.createElement("span"),marker=document.createElement("span"),count=events.filter(e=>e.day===day).length;b.type="button";b.className="gc-button gc-button--quiet";b.dataset.day=day;b.tabIndex=day===selected?0:-1;b.setAttribute("aria-pressed",String(day===selected));b.setAttribute("aria-label",dateLabel.format(parseDay(day))+", "+count+" event"+(count===1?"":"s"));n.textContent=String(Number(day.slice(-2)));marker.className="ca-dot";if(count){const words=document.createElement("span");words.textContent=String(count)+" event"+(count===1?"":"s");marker.dataset.events=String(count);marker.append(words);}marker.setAttribute("aria-hidden","true");b.append(n,marker);td.append(b);}
 tr.append(td);
 }rows.push(tr);
 }grid.replaceChildren(...rows);
 $("ca-day").setAttribute("aria-pressed",String(scope==="day"));$("ca-all").setAttribute("aria-pressed",String(scope==="month"));renderAgenda();
 if(focusDay)(section.hidden?date:grid.querySelector('[data-day="'+selected+'"]')).focus();
}
function choose(value,focusDay=false){try{parseDay(value);}catch{date.value=selected;return;}selected=clamp(value);render(focusDay);}
function month(delta){choose(shiftMonth(selected,delta));}
$("ca-prev").addEventListener("click",()=>{if($("ca-prev").getAttribute("aria-disabled")==="false")month(-1);});$("ca-next").addEventListener("click",()=>{if($("ca-next").getAttribute("aria-disabled")==="false")month(1);});
$("ca-reset").addEventListener("click",()=>choose(sample));date.addEventListener("change",()=>choose(date.value));
grid.addEventListener("click",e=>{const b=e.target.closest("[data-day]");if(b&&!section.hidden)choose(b.dataset.day,true);});
grid.addEventListener("keydown",e=>{if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.matches("[data-day]"))return;const d=e.target.dataset.day;let next;switch(e.key){case"ArrowLeft":next=shiftDays(d,-1);break;case"ArrowRight":next=shiftDays(d,1);break;case"ArrowUp":next=shiftDays(d,-7);break;case"ArrowDown":next=shiftDays(d,7);break;case"Home":next=weekEdge(d);break;case"End":next=weekEdge(d,true);break;case"PageUp":next=shiftMonth(d,-1);break;case"PageDown":next=shiftMonth(d,1);break;default:return;}e.preventDefault();choose(next,true);});
$("ca-day").addEventListener("click",()=>{scope="day";render();});$("ca-all").addEventListener("click",()=>{scope="month";render();});
$("ca-events").addEventListener("click",e=>{const b=e.target.closest("[data-event]"),item=b&&filtered().find(x=>x.id===b.dataset.event);if(!item)return;active=item.id;for(const row of $("ca-events").querySelectorAll("button"))row.setAttribute("aria-pressed",String(row===b));$("ca-detail-title").textContent=item.title;$("ca-detail-time").textContent=item.day+" · "+item.time;$("ca-detail-description").textContent=item.description;$("ca-detail").hidden=false;});
$("ca-close").addEventListener("click",()=>closeDetail(true));
$("ca-theme").addEventListener("change",e=>{if(["light","dark","auto"].includes(e.target.value))document.documentElement.dataset.gcTheme=e.target.value;});
function adapt(){const compact=workspace.clientWidth<308;if(compact&&grid.contains(document.activeElement))date.focus();section.hidden=compact;workspace.dataset.compact=String(compact);}
let width=-1,frame=0;new ResizeObserver(()=>{if(workspace.clientWidth===width)return;width=workspace.clientWidth;if(!frame)frame=requestAnimationFrame(()=>{frame=0;adapt();});}).observe(workspace);
adapt();render();
