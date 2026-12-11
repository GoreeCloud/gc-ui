import {defineCustomElements,initDrawer} from "../src/index.js";
import {createNotificationInbox,createCountBadge,createTaskProgress,createAsyncFeedback,readTextStream,initAnchoredPopover} from "../src/feedback.js";
defineCustomElements();
const $ = id => document.getElementById(id);
const documents = [
  {id:"interaction",title:"Interaction guide",path:"./feedback-stream-guide.txt"},
  {id:"accessibility",title:"Accessibility notes",path:"./feedback-stream-accessibility.txt"},
  {id:"review",title:"Review workflow",path:"./feedback-stream-review.txt"}
];
const reviewed = new Set();
const inbox = createNotificationInbox([],{capacity:20});
let selected, loaded, active;
const rows = new Map();
function refreshProgress() {
  const count=document.createElement("p");
  count.className="rw-progress-count";
  count.textContent=reviewed.size+" of "+documents.length+" guides reviewed";
  $("review-progress").replaceChildren(count,createTaskProgress({label:reviewed.size+" of "+documents.length+" guides reviewed",done:reviewed.size,total:documents.length,phase:reviewed.size===documents.length?"complete":reviewed.size?"working":"queued",confirmed:reviewed.size===documents.length}));
  for(const [id,button] of rows) {
    button.querySelector("small").textContent=reviewed.has(id)?"Reviewed":"Pending";
    button.setAttribute("aria-pressed",String(selected?.id===id));
  }
}
function renderActivity() {
  const badge=createCountBadge({count:inbox.unreadCount,scope:"unread local review notices"});
  $("unread").replaceChildren(...(badge?[badge]:[]));
  $("activity-summary").textContent=inbox.unreadCount+" unread · "+inbox.snapshot().length+" active";
  $("activity-list").replaceChildren();
  for(const item of inbox.snapshot()) {
    const li=document.createElement("li"), text=document.createElement("span"), button=document.createElement("button");
    text.textContent=item.title+(item.read?" · Read":" · Unread");
    button.type="button";button.className="gc-button gc-button--quiet";button.textContent="Archive";
    button.setAttribute("aria-label","Archive "+item.title);
    button.addEventListener("click",()=>{inbox.archive(item.id);renderActivity();$("undo-activity").focus();});
    li.append(text,button);$("activity-list").append(li);
  }
  if(!inbox.snapshot().length) { const li=document.createElement("li");li.textContent="No review activity yet."; $("activity-list").append(li); }
  $("read-all").disabled=inbox.unreadCount===0;
  $("undo-activity").disabled=!inbox.canUndo;
}
$("read-all").addEventListener("click",()=>{inbox.markAllRead();renderActivity();$("activity").querySelector("button").focus();});
$("undo-activity").addEventListener("click",()=>{inbox.undo();renderActivity();$("activity").querySelector("button").focus();});
function state(message,{busy=false,ready=false,kind}={}) {
  $("reader-region").setAttribute("aria-busy",String(busy));
  $("reader-status").textContent=message;
  $("reader-text").hidden=!ready;
  $("reader-feedback").replaceChildren(...(kind?[createAsyncFeedback({state:kind,label:message,rows:3})]:[]));
  $("cancel-document").disabled=!busy;
  $("retry-document").disabled=!selected||busy;
  $("mark-reviewed").disabled=!ready||reviewed.has(selected?.id);
}
async function load(item) {
  active?.abort();
  const controller=new AbortController();
  active=controller;selected=item;loaded=undefined;
  $("reader-title").textContent=item.title;
  $("reader-text").textContent="";
  refreshProgress();
  state("Loading local guide…",{busy:true,kind:"loading"});
  try {
    const response=await fetch(item.path,{signal:controller.signal});
    const result=await readTextStream(response,{signal:controller.signal});
    if(active!==controller)return;
    loaded=item.id;active=undefined;
    $("reader-text").textContent=result.text;
    $("reader-text").scrollTop=0;
    state(result.bytes+" bytes read · "+(reviewed.has(item.id)?"Reviewed":"Awaiting review"),{ready:true});
  } catch {
    if(active!==controller)return;
    active=undefined;
    state("Guide unavailable. Reload to retry.",{kind:"error"});
  }
}
for(const item of documents) {
  const li=document.createElement("li"), button=document.createElement("button"), title=document.createElement("strong"), status=document.createElement("small");
  button.type="button";button.className="gc-button gc-button--quiet";button.dataset.document=item.id;
  title.textContent=item.title;button.append(title,status);li.append(button);$("review-list").append(li);rows.set(item.id,button);
  button.addEventListener("click",()=>load(item));
}
$("review-filter").addEventListener("input",()=>{
  const q=$("review-filter").value.trim().toLowerCase();
  for(const item of documents) rows.get(item.id).parentElement.hidden=!item.title.toLowerCase().includes(q);
  $("no-results").hidden=documents.some(item=>!rows.get(item.id).parentElement.hidden);
});
$("cancel-document").addEventListener("click",()=>{
  if(!active)return;
  active.abort();active=undefined;loaded=undefined;
  state("Loading cancelled. Reload to retry.",{kind:"cancelled"});
  $("retry-document").focus();
});
$("retry-document").addEventListener("click",()=>{if(selected)load(selected);});
$("mark-reviewed").addEventListener("click",()=>{
  if(!selected||loaded!==selected.id||reviewed.has(selected.id))return;
  reviewed.add(selected.id);
  inbox.add({id:selected.id,title:selected.title+" reviewed",group:"Review"});
  refreshProgress();renderActivity();
  state("Review recorded in this session.",{ready:true});
  $("retry-document").focus();
});
const anchor=initAnchoredPopover($("activity-trigger"),$("activity"));
const drawer=initDrawer($("preferences"),$("preferences-trigger"),$("preferences-close"));
$("review-theme").addEventListener("change",()=>{document.documentElement.dataset.gcTheme=$("review-theme").value;});
refreshProgress();renderActivity();
window.addEventListener("pagehide",event=>{if(event.persisted)return;active?.abort();anchor.dispose();drawer();inbox.dispose();});
