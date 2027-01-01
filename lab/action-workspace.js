import {ATLAS,applyAtlasTheme} from "./theme-atlas.js";
import {createCustomAppearance} from "./custom-appearance.js";
import {createThemeVault} from "./theme-vault.js";
import {createThemeContinuum} from "./theme-continuum.js";
import {renderActionTrail} from "./action-trail.js";
import {createPulseDeadline} from "./pulse-deadline.js";
import {createPulse} from "./pulse.js";
import {createTaskProgress,readTextStream} from "../src/feedback.js";
import {createMembershipHistory} from "./action-history.js";
import {createActionRegistry} from "./action-registry.js";
import {createActionSurfaceAdapter,bindActionShortcuts} from "./action-surfaces.js";
import {initCommandPalette} from "../src/commands.js";
import {initActionMenu} from "../src/menu.js";
import {defineCustomElements} from "../src/index.js";

defineCustomElements();
const byId = id => document.getElementById(id);
// Explicit, app-scoped local preference. CSS resolves the system appearance.
const atlasFamily=byId("atlas-family"),atlasMode=byId("atlas-mode");
const atlasSave=byId("atlas-save"),atlasReset=byId("atlas-reset"),atlasForget=byId("atlas-forget");
const atlasStatus=byId("atlas-status"),themeStore=createThemeContinuum(()=>window.localStorage);
for(const [key,palette] of Object.entries(ATLAS)){
 const option=document.createElement("option");
 option.value=key;option.textContent=palette.label;atlasFamily.append(option);
}
const appTheme=Object.freeze({family:document.documentElement.dataset.gcPalette||"default",mode:document.documentElement.dataset.gcTheme||"auto"});
const custom=createCustomAppearance(document.documentElement),vault=createThemeVault(()=>window.localStorage);
const customFamily=byId("custom-family"),customMode=byId("custom-mode"),customApply=byId("custom-apply"),customReturn=byId("custom-return"),customStatus=byId("custom-status");
let vaultSnapshot=vault.read(),priorAtlas=null;
const customControls=()=>{
 customFamily.disabled=vaultSnapshot.status!=="ready"||vaultSnapshot.themes.length===0;
 customApply.disabled=customFamily.disabled||!vaultSnapshot.themes.some(t=>t.name===customFamily.value);
 customReturn.disabled=!custom.active;
 for(const c of [atlasFamily,atlasMode,atlasSave,atlasForget])c.disabled=!!custom.active;
};
const refreshCustom=(message="")=>{
 const previous=customFamily.value;vaultSnapshot=vault.read();customFamily.replaceChildren();
 const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Choose a saved theme";customFamily.append(placeholder);
 for(const t of vaultSnapshot.themes){const opt=document.createElement("option");opt.value=t.name;opt.textContent=t.name;customFamily.append(opt);}
 customFamily.value=vaultSnapshot.themes.some(t=>t.name===previous)?previous:"";
 const state=vaultSnapshot.status==="ready"?vaultSnapshot.themes.length+" saved themes.":vaultSnapshot.status==="invalid"?"Saved themes could not be read. Nothing was changed.":"Saved themes are unavailable in this browser.";
 customStatus.textContent=(message?message+" ":"")+state+(custom.active?" Previewing: "+custom.active.name+".":"");
 customControls();
};
const restoredTheme=themeStore.read();
let savedTheme=restoredTheme.preference;
let storageKnown=restoredTheme.status==="empty"||restoredTheme.status==="restored";
const showTheme=p=>{
 custom.clear();priorAtlas=null;
 applyAtlasTheme(document.documentElement,p);atlasFamily.value=p.family;atlasMode.value=p.mode;
 customControls();
};
const currentTheme=()=>({family:atlasFamily.value,mode:atlasMode.value});
const description=p=>(p.family==="default"?"App default":ATLAS[p.family].label)+" · "+({auto:"System",light:"Light",dark:"Dark"}[p.mode]);
const previewStatus=()=>{
 const current=currentTheme();
 if(!storageKnown)atlasStatus.textContent="Preview only. Saved theme not verified.";
 else if(!savedTheme)atlasStatus.textContent="Preview only. No saved theme.";
 else if(savedTheme.family===current.family&&savedTheme.mode===current.mode)atlasStatus.textContent="Saved on this browser: "+description(savedTheme)+".";
 else atlasStatus.textContent="Preview only. Saved: "+description(savedTheme)+".";
};
showTheme(savedTheme||appTheme);
if(restoredTheme.status==="invalid")atlasStatus.textContent="Saved theme invalid. App default restored; no data changed.";
else if(restoredTheme.status==="unavailable")atlasStatus.textContent="Local storage unavailable. App default restored.";
else previewStatus();
refreshCustom();
const onCustomSelection=()=>customControls();
const onCustomRefresh=()=>refreshCustom();
const onCustomApply=()=>{
 const current=vault.read();
 if(current.status!=="ready"||current.revision!==vaultSnapshot.revision){refreshCustom("Collection changed or unavailable. No theme applied.");return;}
 const draft=current.themes.find(t=>t.name===customFamily.value);if(!draft)return;
 const previous=priorAtlas||currentTheme();
 if(!custom.apply(draft,customMode.value)){refreshCustom("This theme did not pass the contrast check. Nothing was applied.");return;}
 priorAtlas=previous;customControls();
 atlasStatus.textContent="Previewing your theme. Your saved choice is unchanged.";
 customStatus.textContent="Applied "+draft.name+" · "+({auto:"System",light:"Light",dark:"Dark"}[customMode.value])+". For this visit only.";
};
const onCustomReturn=()=>{
 if(!custom.active)return;
 showTheme(priorAtlas||appTheme);previewStatus();refreshCustom("Preview stopped.");
};
customFamily.addEventListener("change",onCustomSelection);
customApply.addEventListener("click",onCustomApply);
customReturn.addEventListener("click",onCustomReturn);
// Another window may change the collection. This one follows by itself.
window.addEventListener("storage",onCustomRefresh);
const updateAtlas=()=>{showTheme(currentTheme());previewStatus();};
const saveAtlas=()=>{
 const p=currentTheme();
 if(themeStore.save(p.family,p.mode)==="saved"){savedTheme=p;storageKnown=true;previewStatus();}
 else{storageKnown=false;atlasStatus.textContent="Save could not be verified. Preview unchanged.";}
};
const resetAtlas=()=>{showTheme(appTheme);previewStatus();refreshCustom();};
const forgetAtlas=()=>{
 if(themeStore.forget()==="forgotten"){savedTheme=null;storageKnown=true;atlasStatus.textContent="Saved theme forgotten. Preview unchanged.";}
 else{storageKnown=false;atlasStatus.textContent="Removal could not be verified. Preview unchanged.";}
};
atlasFamily.addEventListener("change",updateAtlas);
atlasMode.addEventListener("change",updateAtlas);
atlasSave.addEventListener("click",saveAtlas);
atlasReset.addEventListener("click",resetAtlas);
atlasForget.addEventListener("click",forgetAtlas);
const disposeAtlas=()=>{
 customFamily.removeEventListener("change",onCustomSelection);customApply.removeEventListener("click",onCustomApply);
 customReturn.removeEventListener("click",onCustomReturn);window.removeEventListener("storage",onCustomRefresh);
 atlasFamily.removeEventListener("change",updateAtlas);atlasMode.removeEventListener("change",updateAtlas);
 atlasSave.removeEventListener("click",saveAtlas);atlasReset.removeEventListener("click",resetAtlas);atlasForget.removeEventListener("click",forgetAtlas);
};

const rows = [
 {id:"navigation",title:"Navigation specification",detail:"Interaction design · 6 sections"},
 {id:"motion",title:"Motion guidelines",detail:"Experience design · 4 sections"},
 {id:"palette",title:"Semantic color contract",detail:"Design tokens · 8 sections"},
 {id:"native",title:"Native adapter checklist",detail:"Platform integration · 5 sections"},
 {id:"privacy",title:"Local state and privacy",detail:"Architecture · 3 sections"}
];
const selected = new Set();
const history = createMembershipHistory({ids:rows.map(row=>row.id)});
const controls = new Map();
const status = (text,fromPulse=false) => {const node=byId("action-status");node.parentElement.classList.toggle("aw-feedback--announcement",fromPulse);node.textContent=text;};
const shared = ["palette","toolbar","menu"];
let refreshController=null;
let disposed=false;
const pulse=createPulse(renderPulse);
function renderPulse(snapshot){
 const region=byId("pulse-region"),meter=byId("pulse-meter"),message=byId("pulse-status"),cancel=byId("cancel-refresh");
 region.hidden=snapshot.phase==="idle";
 const active=["working","cancelling","timing-out"].includes(snapshot.phase);
 if((!active||snapshot.phase!=="working")&&document.activeElement===cancel)byId("open-actions").focus();
 cancel.hidden=!active;
 cancel.disabled=snapshot.phase!=="working";
 meter.replaceChildren();
 if(snapshot.phase!=="idle"&&snapshot.phase!=="cancelled"){
  meter.append(createTaskProgress({label:"Queue refresh checks",done:snapshot.done,total:snapshot.total,phase:snapshot.phase==="complete"?"complete":["failed","timed-out"].includes(snapshot.phase)?"failed":snapshot.phase!=="working"?"paused":"working",confirmed:snapshot.phase==="complete"}));
 }
 message.textContent={idle:"",working:"Refreshing local queue…",cancelling:"Cancellation requested. Waiting for the read to stop.","timing-out":"Refresh deadline reached. Stopping the local read.","timed-out":"Refresh timed out. Local changes preserved. Retry using Refresh queue.",complete:"Local queue refreshed. Review changes preserved.",failed:"Refresh failed. Local changes preserved. Retry using Refresh queue.",cancelled:"Refresh cancelled. Local changes preserved."}[snapshot.phase];
 byId("pulse-count").textContent=snapshot.phase==="idle"?"":snapshot.done+" of "+snapshot.total+" checks";
}
async function refreshQueue(signal){
 const token=pulse.begin(2);
 if(!token)throw Error("Refresh already active");
 status("Refreshing local queue…",true);
 const controller=createPulseDeadline({signal,onAbort(reason){
  pulse.requestCancel(token,reason);
  if(!disposed)status(reason==="timed-out"?"Refresh deadline reached. Stopping the local read.":"Cancellation requested. Waiting for the read to stop.",true);
 }});
 refreshController=controller;
 try{
  const response=await fetch("./review-queue.json",{signal:controller.signal,cache:"no-store",redirect:"error"});
  const {text}=await readTextStream(response,{signal:controller.signal,limit:8192});
  if(controller.signal.aborted)throw Error("Cancelled");
  pulse.measure(token,1);
  const incoming=JSON.parse(text);
  if(!Array.isArray(incoming)||incoming.length!==rows.length||
    incoming.some((row,i)=>!row||row.id!==rows[i].id||typeof row.title!=="string"||!row.title.trim()||row.title.length>160||typeof row.detail!=="string"||row.detail.length>160))
   throw Error("Invalid local queue");
  if(controller.signal.aborted||disposed)throw Error("Cancelled");
  for(let i=0;i<rows.length;i++){
   rows[i].title=incoming[i].title;rows[i].detail=incoming[i].detail;
   const control=controls.get(rows[i].id);control.title.textContent=rows[i].title;control.detail.textContent=rows[i].detail;
  }
  pulse.measure(token,2);pulse.settle(token,"complete");
  status("Local queue refreshed. Review changes preserved.",true);
 }catch{
  if(controller.reason==="timed-out"){pulse.settle(token,"timed-out");if(!disposed)status("Refresh timed out. Local changes preserved. Try again.",true);}
  else if(controller.signal.aborted){pulse.settle(token,"cancelled");if(!disposed)status("Refresh cancelled. Local changes preserved.",true);return "cancelled";}
  else{pulse.settle(token,"failed");if(!disposed)status("Refresh failed. Local changes preserved. Try again.",true);}
  throw Error("Refresh did not complete");
 }finally{
  controller.dispose();
  if(refreshController===controller)refreshController=null;
 }
}
const applyReview = (member,label) => {
 const outcome=history.apply({ids:[...selected],member,label,expectedRevision:history.snapshot().revision});
 if(outcome.status!=="changed")throw Error("No applicable change");
 status(outcome.changed+" document"+(outcome.changed===1?"":"s")+(member?" marked reviewed.":" returned to review."));
};
const moveHistory = undo => {
 const before=history.snapshot(), label=undo?before.undoLabel:before.redoLabel;
 const outcome=undo?history.undo(before.revision):history.redo(before.revision);
 if(outcome.status!=="changed")throw Error("History unavailable");
 status((undo?"Undid: ":"Redid: ")+label+". "+outcome.changed+" document"+(outcome.changed===1?"":"s")+" changed.");
};
const registry = createActionRegistry({
 actions:[
  {id:"review.mark",label:"Mark reviewed",keywords:"approve complete",surfaces:[...shared,"shortcut"],run(){applyReview(true,"Mark reviewed");}},
  {id:"review.reopen",label:"Return to review",keywords:"reopen",surfaces:shared,run(){applyReview(false,"Return to review");}},
  {id:"review.undo",label:"Undo last change",keywords:"undo history",surfaces:[...shared,"shortcut"],run(){moveHistory(true);}},
  {id:"review.redo",label:"Redo last change",keywords:"redo history",surfaces:[...shared,"shortcut"],run(){moveHistory(false);}},
  {id:"review.refresh",label:"Refresh queue",keywords:"reload update",surfaces:["palette"],async run({signal}){
    return await refreshQueue(signal);
  }},
  {id:"review.sync",label:"Sync review state",keywords:"devices cloud",surfaces:["palette"],run(){throw Error("Not connected");}}
 ],
 availability(id){
  if(id==="review.sync")return "planned";
  const snapshot=history.snapshot(),reviewed=new Set(snapshot.members);
  if(id==="review.undo")return snapshot.canUndo?"enabled":"disabled";
  if(id==="review.redo")return snapshot.canRedo?"enabled":"disabled";
  if(id==="review.mark")return [...selected].some(id=>!reviewed.has(id))?"enabled":"disabled";
  if(id==="review.reopen")return [...selected].some(id=>reviewed.has(id))?"enabled":"disabled";
  return "enabled";
 }
});
for(const row of rows){
 const li=document.createElement("li");li.className="aw-item";
 const label=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.id="row-"+row.id;
 const text=document.createElement("span"),title=document.createElement("strong"),detail=document.createElement("small"),state=document.createElement("span");
 title.textContent=row.title;detail.textContent=row.detail;text.append(title,detail);state.className="aw-state";state.id="state-"+row.id;
 input.setAttribute("aria-describedby",state.id);label.append(input,text);li.append(label,state);byId("queue").append(li);
 input.addEventListener("change",()=>{if(input.checked)selected.add(row.id);else selected.delete(row.id);render();});
 controls.set(row.id,{input,state,title,detail});
}
for(const a of registry.list({surface:"palette"})){
 const li=document.createElement("li"),b=document.createElement("button"),label=document.createElement("span"),meta=document.createElement("span");
 b.type="button";b.className="gc-command__item";b.dataset.gcCommand=a.id;b.dataset.gcKeywords=a.keywords;
 label.textContent=a.label;meta.className="gc-command__meta";meta.dataset.awState="";b.append(label,meta);li.append(b);byId("action-list").append(li);
}
const adapter=createActionSurfaceAdapter(registry,{onChange:render});
const palette=initCommandPalette(byId("action-dialog"),{trigger:byId("open-actions"),onSelect:adapter.handler("palette","data-gc-command")});
byId("close-actions").addEventListener("click",()=>palette.close());
// Explicit close routes native Escape through cooperative cancellation immediately.
byId("action-dialog").addEventListener("cancel",event=>{event.preventDefault();palette.close();});
byId("action-dialog").addEventListener("keydown",event=>{
 if(event.key==="Escape"&&!event.isComposing){event.preventDefault();palette.close();}
});
initActionMenu(byId("more-actions"),byId("action-menu"),{onSelect:adapter.handler("menu","data-aw-action")});
const surfaceBindings = Object.fromEntries(["toolbar","menu","palette"].map(surface=>{
 const selector=surface==="palette"?"[data-gc-command]":surface==="menu"?"#action-menu [data-aw-action]":".aw-tools [data-aw-action]";
 return [surface,Array.from(document.querySelectorAll(selector),button=>({
  id:surface==="palette"?button.dataset.gcCommand:button.dataset.awAction,button,
  label:button.querySelector(surface==="palette"?"span:first-child":"[data-aw-label]"),
  detail:button.querySelector("[data-aw-state]")??undefined
 }))];
}));
const stateText={enabled:"Ready",disabled:"Select applicable documents",planned:"Planned",unavailable:"Unavailable","in-development":"In development"};
const shortcutBinding=bindActionShortcuts(byId("action-scope"),adapter,{
 bindings:[{id:"review.mark",key:"Enter",shift:true},{id:"review.undo",key:"Z"},{id:"review.redo",key:"Z",shift:true}],
 isActive:()=>!byId("action-dialog").open&&!byId("action-menu").matches(":popover-open"),
 onOutcome(outcome,id){
  if(outcome.status==="disabled")status(id==="review.undo"?"Nothing to undo.":id==="review.redo"?"Nothing to redo.":"Select documents that need review.");
  else if(outcome.status==="failed"&&id!=="review.refresh")status("Action could not be completed. Try again.");
  else if(outcome.status==="busy")status("Action is already running.");
 }
});
// Scope is the lifetime of this static reference document; hosts dispose on unmount.
window.addEventListener("pagehide",event=>{if(!event.persisted){disposed=true;document.removeEventListener("visibilitychange",update);window.removeEventListener("online",update);disposeAtlas();refreshController?.abort();pulse.dispose();shortcutBinding.dispose();history.dispose();}});
function render(){
 if(disposed)return;
 const snapshot=history.snapshot(),reviewed=new Set(snapshot.members);
 renderActionTrail({previous:byId("history-status"),next:byId("history-redo")},snapshot);
 for(const [id,{input,state}] of controls){
  input.checked=selected.has(id);state.dataset.reviewed=String(reviewed.has(id));state.textContent=reviewed.has(id)?"Reviewed":"Needs review";
 }
 byId("select-all").checked=selected.size===rows.length;
 byId("select-all").indeterminate=selected.size>0&&selected.size<rows.length;
 byId("queue-count").textContent=rows.length+" documents";
 byId("review-count").textContent=reviewed.size+" of "+rows.length+" reviewed";
 byId("selection-count").textContent=selected.size?selected.size+" selected":"No selection";
 for(const surface of ["toolbar","menu","palette"]){
  adapter.project(surface,surfaceBindings[surface],{stateText});
 }

 // Existing palette owns search filtering and keyboard behavior.
 palette.refresh();
}
byId("select-all").addEventListener("change",event=>{
 for(const row of rows){if(event.target.checked)selected.add(row.id);else selected.delete(row.id);}render();
});
for(const button of document.querySelectorAll(".aw-tools [data-aw-action]"))button.addEventListener("click",async()=>{
 if(button.getAttribute("aria-disabled")==="true")return;
 const id=button.dataset.awAction;
 const controller=new AbortController();

 const pending=adapter.invoke(id,{surface:"toolbar",signal:controller.signal});
 try{const outcome=await pending;if(outcome.status==="failed"&&id!=="review.refresh")status("Action could not be completed. Try again.");}
 finally{if(!disposed)render();}
});
byId("cancel-refresh").addEventListener("click",()=>refreshController?.abort());
// The queue keeps itself up to date, so it needs no Refresh button.
const update=async()=>{
 if(disposed||document.hidden||refreshController||byId("action-dialog").open)return;
 try{await adapter.invoke("review.refresh",{surface:"palette",signal:new AbortController().signal});}
 finally{if(!disposed)render();}
};
document.addEventListener("visibilitychange",update);
window.addEventListener("online",update);
render();
