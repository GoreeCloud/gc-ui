import { markWorkspaceChanged } from "./workspace-shell.js";
import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id);
const events=[{id:1,date:"2026-12-04",time:"09:00",title:"Reading time"},{id:2,date:"2026-12-04",time:"16:30",title:"Pick up groceries"},{id:3,date:"2026-12-09",time:"12:00",title:"Lunch with a friend"},{id:4,date:"2026-12-19",time:"10:00",title:"Weekend market"}];
let year=2026,month=11,selected="2026-12-04",nextId=5;
const fmt=(d,options)=>new Intl.DateTimeFormat(undefined,{...options,timeZone:"UTC"}).format(d);
const dayKey=(y,m,d)=>new Date(Date.UTC(y,m,d)).toISOString().slice(0,10);
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
function render(){
 $("month-title").textContent=fmt(new Date(Date.UTC(year,month,1)),{month:"long",year:"numeric"});
 const start=new Date(Date.UTC(year,month,1)).getUTCDay(),days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 const rows=[];
 for(let w=0;w<Math.ceil((start+days)/7);w++){
  const tr=document.createElement("tr");
  for(let j=0;j<7;j++){const td=document.createElement("td"),d=w*7+j-start+1;
   if(d>0&&d<=days){
    const key=dayKey(year,month,d),b=document.createElement("button"),number=document.createElement("strong"),count=document.createElement("small"),n=events.filter(e=>e.date===key).length;
    b.type="button";b.dataset.date=key;b.tabIndex=key===selected?0:-1;b.setAttribute("aria-pressed",String(key===selected));b.setAttribute("aria-label",fmt(new Date(key+"T00:00:00Z"),{dateStyle:"full"})+(n?", "+n+" events":""));number.textContent=d;count.textContent=n?String(n):"";count.className="event-count";b.append(number,count);
    const labels=document.createElement("span");labels.className="calendar-event-labels";labels.setAttribute("aria-hidden","true");
    for(const event of events.filter(e=>e.date===key).sort((a,b)=>a.time.localeCompare(b.time)).slice(0,2)){
      const label=document.createElement("span");label.textContent=event.time+" "+event.title;labels.append(label);
    }
    b.append(labels);td.append(b);
   }tr.append(td);
  }rows.push(tr);
 }
 $("month-days").replaceChildren(...rows);
 $("agenda-title").textContent=fmt(new Date(selected+"T00:00:00Z"),{weekday:"long",month:"short",day:"numeric"});
 const dayEvents=events.filter(e=>e.date===selected).sort((a,b)=>a.time.localeCompare(b.time));
 $("agenda-count").textContent=dayEvents.length+" event"+(dayEvents.length===1?"":"s");
 $("agenda-empty").hidden=!!dayEvents.length;
 $("agenda-events").replaceChildren(...dayEvents.map(e=>{const li=document.createElement("li"),time=document.createElement("time"),name=document.createElement("span"),remove=document.createElement("button");time.textContent=e.time;time.dateTime=e.time;name.textContent=e.title;remove.className="gc-button gc-button--quiet gc-button--icon";remove.type="button";remove.dataset.remove=e.id;remove.setAttribute("aria-label","Remove "+e.title);const icon=document.createElement("gc-icon");icon.setAttribute("name","trash");icon.setAttribute("size","20");remove.append(icon);li.append(time,name,remove);return li;}));
}
function moveMonth(delta){const d=new Date(Date.UTC(year,month+delta,1));year=d.getUTCFullYear();month=d.getUTCMonth();selected=dayKey(year,month,1);render();}
$("month-prev").addEventListener("click",()=>moveMonth(-1));$("month-next").addEventListener("click",()=>moveMonth(1));$("month-today").addEventListener("click",()=>{year=2026;month=11;selected="2026-12-04";render();});
$("month-days").addEventListener("click",e=>{const b=e.target.closest("button[data-date]");if(!b)return;selected=b.dataset.date;render();$("month-days").querySelector('[data-date="'+selected+'"]').focus({preventScroll:true});});
$("agenda-events").addEventListener("click",e=>{const b=e.target.closest("button[data-remove]");if(!b)return;const index=events.findIndex(x=>x.id===Number(b.dataset.remove));if(index<0)return;markWorkspaceChanged();events.splice(index,1);render();$("event-title").focus();$("calendar-status").textContent="Event removed from this visit.";});
$("event-title").addEventListener("input",e=>{e.target.setCustomValidity("");if(e.target.value.trim())markWorkspaceChanged();});
$("event-form").addEventListener("submit",e=>{e.preventDefault();const field=$("event-title"),title=field.value.trim();if(!title){field.setCustomValidity("Enter an event title.");field.reportValidity();return;}markWorkspaceChanged();events.push({id:nextId++,date:selected,time:$("event-time").value,title});field.value="";render();$("calendar-status").textContent="Event added for this visit.";field.focus();});render();

$("month-days").addEventListener("keydown",e=>{
 const b=e.target.closest("button[data-date]");if(!b)return;
 const rtl=getComputedStyle(b).direction==="rtl",delta={ArrowLeft:rtl?1:-1,ArrowRight:rtl?-1:1,ArrowUp:-7,ArrowDown:7}[e.key];
 if(delta===undefined&&!["Home","End"].includes(e.key))return;
 e.preventDefault();
 const date=new Date(b.dataset.date+"T00:00:00Z");
 date.setUTCDate(date.getUTCDate()+(delta??(e.key==="Home"?-date.getUTCDay():6-date.getUTCDay())));
 year=date.getUTCFullYear();month=date.getUTCMonth();selected=dayKey(year,month,date.getUTCDate());
 render();$("month-days").querySelector('[data-date="'+selected+'"]').focus();
});
