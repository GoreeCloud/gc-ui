import {initDisclosure} from "./disclosure.js";
import {renderActionTrail} from "./action-trail.js";
import {initInspector} from "./inspector.js";
import {createContinuum} from "./continuum.js";
import {initWorkspaceSplit} from "./workspace-split.js";
import {createFlow} from "./flow.js";
import {createActionLens} from "./action-lens.js";
import {createActionRegistry} from "./action-registry.js";
import {createActionSurfaceAdapter,bindActionShortcuts} from "./action-surfaces.js";
import {createMembershipHistory} from "./action-history.js";
import {initCommandPalette} from "../src/commands.js";
// Lab-only synthetic content. Never connected to a file or storage service.
const samples = new Map([
  [
    "Family photos",
    {
      "title": "Sample photo collection",
      "body": "Vacation album\nFamily gathering\nGarden photographs\nFavorite moments"
    }
  ],
  [
    "Travel notes.md",
    {
      "title": "Weekend itinerary",
      "body": "Friday — arrive and settle in.\nSaturday — walk the waterfront and visit the local market.\nSunday — breakfast, pack and head home."
    }
  ],
  [
    "Recipe index.md",
    {
      "title": "Recipe index",
      "body": "Breakfast — blueberry oatmeal.\nLunch — roasted vegetable wraps.\nDinner — lemon and herb pasta."
    }
  ],
  [
    "Reading list.md",
    {
      "title": "Reading list",
      "body": "Next — a short novel.\nIn progress — a history of maps.\nFinished — essays on nature."
    }
  ]
]);
const appearance = document.querySelector("#appearance");
const filter = document.querySelector("#filter");
const rows = [...document.querySelectorAll("#files > li")];
const count = document.querySelector("#result-count");
const preview = document.querySelector("#document-preview");
const actions = document.querySelector("#preview-actions");
const inspector = document.querySelector("#file-inspector");
let selected = null;
let selectionRevision = 0;
const byId = id => document.getElementById(id);
const favoritesOnly=byId("favorites-only");
const history=createMembershipHistory({ids:rows.map(row=>row.querySelector("button").dataset.fileId)});
const selectedId=()=>selected?.querySelector("button").dataset.fileId ?? null;
const favoriteStatus=text=>{byId("file-action-status").textContent=text;};
const inspector=initInspector({trigger:byId("inspector-toggle"),panel:byId("file-inspector"),close:byId("inspector-close"),empty:byId("inspector-empty"),properties:byId("inspector-properties"),fields:{name:byId("inspector-name"),kind:byId("inspector-kind"),lines:byId("inspector-lines"),favorite:byId("inspector-favorite")}});
function renderInspector(){
 const button=selected?.querySelector("button"),sample=button&&samples.get(button.dataset.file);
 inspector.update(sample?{name:button.dataset.file,kind:button.dataset.kind,body:sample.body,favorite:history.snapshot().members.includes(selectedId())}:null);
}

const shared=["toolbar","palette","shortcut","lens"];
const registry=createActionRegistry({
 actions:[
  {id:"files.favorite",label:"Toggle favorite",keywords:"star bookmark",surfaces:["toolbar","palette","lens"],run(){
   const id=selectedId(),before=history.snapshot();
   if(!id)throw Error("No selected file");
   const member=!before.members.includes(id);
   const result=history.apply({ids:[id],member,label:member?"Add favorite":"Remove favorite",expectedRevision:before.revision});
   if(result.status!=="changed")throw Error("No change");
   favoriteStatus(member?"Added to favorites.":"Removed from favorites.");
  }},
  {id:"files.undo",label:"Undo",keywords:"undo favorite",surfaces:shared,run(){
   const before=history.snapshot();
   if(history.undo(before.revision).status!=="changed")throw Error("Nothing to undo");
   favoriteStatus("Undid: "+before.undoLabel+".");
  }},
  {id:"files.redo",label:"Redo",keywords:"redo favorite",surfaces:shared,run(){
   const before=history.snapshot();
   if(history.redo(before.revision).status!=="changed")throw Error("Nothing to redo");
   favoriteStatus("Redid: "+before.redoLabel+".");
  }}
 ],
 availability(id){
  const before=history.snapshot();
  if(id==="files.favorite")return selectedId()?"enabled":"disabled";
  if(id==="files.undo")return before.canUndo?"enabled":"disabled";
  return before.canRedo?"enabled":"disabled";
 }
});
const adapter=createActionSurfaceAdapter(registry,{onChange:renderFavorites});
const lens=createActionLens({registry,adapter,context:()=>{
 const id=selectedId(),snapshot=history.snapshot();
 return {key:selectionRevision+":"+snapshot.revision+":"+(id??"none"),kind:id?(snapshot.members.includes(id)?"favorite":"file"):"empty"};
},rules:[
 {id:"files.favorite",when:c=>c.kind!=="empty",label:c=>c.kind==="favorite"?"Remove from favorites":"Add to favorites",reason:"Change the selected file’s favorite status."},
 {id:"files.undo",when:()=>true,reason:"Reverse the last local favorite change."},
 {id:"files.redo",when:()=>true,reason:"Restore the last undone favorite change."}
]});
let lensProjection=lens.snapshot();
const lensControls=new Map();
for(const id of ["files.favorite","files.undo","files.redo"]){
 const row=document.createElement("div"),button=document.createElement("button"),reason=document.createElement("p");
 row.className="cf-lens-row";button.type="button";button.className="gc-button gc-button--quiet";
 button.dataset.lensAction=id;reason.id="lens-reason-"+id.replace(".","-");reason.className="gc-support";
 button.setAttribute("aria-describedby",reason.id);row.append(button,reason);byId("file-lens-actions").append(row);
 lensControls.set(id,{row,button,reason});
 button.addEventListener("click",async()=>{
  const outcome=await lens.invoke(lensProjection,id);
  if(outcome.status!=="completed")favoriteStatus(outcome.status==="stale"?"Selection changed. Choose an action again.":"Action unavailable. Try again.");
  renderFavorites();
 });
}
function renderLens(){
 lensProjection=lens.snapshot();
 const visible=new Map(lensProjection.items.map(item=>[item.id,item]));
 byId("file-lens-context").textContent=selectedId()?"Suggestions for the selected file and local history.":"Suggestions for local history.";
 for(const [id,{row,button,reason}] of lensControls){
  const item=visible.get(id);
  if(!item && row.contains(document.activeElement))byId("file-commands").focus();
  row.hidden=!item;button.disabled=!item;button.textContent=item?.label??"";reason.textContent=item?.reason??"";
 }
 byId("file-lens-empty").hidden=lensProjection.items.length>0;
}
const paletteButtons=[];
for(const action of registry.list({surface:"palette"})){
 const li=document.createElement("li"),button=document.createElement("button"),label=document.createElement("span"),detail=document.createElement("span");
 button.type="button";button.className="gc-command__item";button.dataset.gcCommand=action.id;button.dataset.gcKeywords=action.keywords;
 detail.className="gc-command__meta";button.append(label,detail);li.append(button);byId("file-command-list").append(li);
 paletteButtons.push({id:action.id,button,label,detail});
}
const toolbarButtons=Array.from(document.querySelectorAll(".cf-actions [data-gc-action]"),button=>({id:button.dataset.gcAction,button,label:button.querySelector("[data-file-action-label]")}));
const dialog=byId("file-command-dialog");
const palette=initCommandPalette(dialog,{trigger:byId("file-commands"),onSelect:adapter.handler("palette","data-gc-command")});
byId("file-command-close").addEventListener("click",()=>palette.close());
for(const {id,button} of toolbarButtons)button.addEventListener("click",async()=>{
 if(button.getAttribute("aria-disabled")==="true")return;
 try{const result=await adapter.invoke(id,{surface:"toolbar"});if(result.status!=="completed")favoriteStatus("Action unavailable. Select a file or try again.");}
 catch{favoriteStatus("Action could not be completed.");}
});
const shortcuts=bindActionShortcuts(document.querySelector(".cf-workspace"),adapter,{
 bindings:[{id:"files.undo",key:"Z"},{id:"files.redo",key:"Z",shift:true}],
 isActive:()=>!dialog.open,
 onOutcome(result,id){if(result.status!=="completed")favoriteStatus(id==="files.undo"?"Nothing to undo.":"Nothing to redo.");}
});
window.addEventListener("pagehide",event=>{if(!event.persisted){shortcuts.dispose();lens.dispose();history.dispose();previewFlow.dispose();workspaceSplit.dispose();inspector.dispose();layoutDisclosure.dispose();}});
function renderFavorites(){
 updateFilter();
 const members=history.snapshot().members;
 byId("file-favorite").setAttribute("aria-pressed",String(members.includes(selectedId())));
 const stateText={enabled:"Ready",disabled:"Unavailable"};
 adapter.project("toolbar",toolbarButtons,{stateText});
 adapter.project("palette",paletteButtons,{stateText});
 palette.refresh();
 renderLens();
 renderInspector();
 renderActionTrail({previous:byId("file-trail-previous"),next:byId("file-trail-next")},history.snapshot());
}

appearance.addEventListener("change", () => {
  if (["light", "dark"].includes(appearance.value)) document.documentElement.dataset.gcTheme = appearance.value;
});
function select(row, {animate=true}={}) {
  const changed=selected!==row;
  if(changed)selectionRevision++;
  selected = row;
  const button = row?.querySelector("button");
  const sample = button && samples.get(button.dataset.file);
  document.querySelector("#selected-file").textContent = sample ? button.dataset.file : "Select a sample file";
  document.querySelector("#selected-kind").textContent = sample ? button.dataset.kind : "No file selected.";
  document.querySelector("#preview-title").textContent = sample?.title ?? "";
  document.querySelector("#preview-text").textContent = sample?.body ?? "";
  // Restore focus before hiding a contextual control, including when filtering.
  if (!sample && (actions.contains(document.activeElement) || inspector.contains(document.activeElement))) filter.focus();
  preview.hidden = !sample;
  actions.hidden = !sample;
  inspector.hidden = !sample;
  document.querySelector("#inspector-name").textContent = sample ? button.dataset.file : "";
  document.querySelector("#inspector-kind").textContent = sample ? button.dataset.kind : "";
  document.querySelector("#inspector-lines").textContent = sample ? String(sample.body.split("\n").length) : "";
  if (!sample) inspector.open = false;
  for (const item of rows) item.querySelector("button").setAttribute("aria-pressed", String(item === row));
}
function updateFilter() {
  const query = filter.value.trim().toLocaleLowerCase();
  let visible = 0;
  const members=history.snapshot().members;
  for (const row of rows) {
    const button = row.querySelector("button");
    row.hidden = !(`${button.dataset.file} ${button.dataset.kind}`.toLocaleLowerCase().includes(query)) || (favoritesOnly.checked && !members.includes(button.dataset.fileId));
    const text=button.querySelector(".cf-row-text");
    let mark=text.querySelector("[data-favorite-state]");
    if(!mark){mark=document.createElement("span");mark.dataset.favoriteState="";mark.className="gc-support";text.append(mark);}
    mark.textContent=members.includes(button.dataset.fileId)?"Favorite":"";mark.hidden=!members.includes(button.dataset.fileId);
    if (!row.hidden) visible++;
  }
  count.textContent = `${visible} sample file${visible === 1 ? "" : "s"}`;
  document.querySelector("#empty-results").hidden = visible !== 0;
  byId("empty-results").textContent=favoritesOnly.checked?"No matching favorites. Turn off Favorites only to browse all files.":"No matching files. Change your filter.";
  // Never leave the preview implying that a filtered-out item remains selected.
  if (selected?.hidden) {if(selected.contains(document.activeElement))favoritesOnly.focus();select(null);}
}
document.querySelector("#show-in-browse").addEventListener("click",()=>{
  if(selected && !selected.hidden) selected.querySelector("button").focus();
});
document.querySelector("#clear-preview").addEventListener("click",()=>select(null));
filter.addEventListener("input", updateFilter);
for (const row of rows) row.querySelector("button").addEventListener("click", () => select(row));
updateFilter();
select(rows.find(row => !row.hidden && row.querySelector("button").dataset.file === "Travel notes.md") ?? null);

// Controls are available only when the actual layout is a split workspace.
// A resize never changes the stored-in-session width choice or selection.
const wrapper = document.querySelector("#adaptive-workspace");
const workspace = document.querySelector("#file-workspace");
const controls = document.querySelector("#workspace-controls");
const widthControl = document.querySelector("#workspace-width");
function updateWidth() {
  const width = widthControl.valueAsNumber;
  if (!Number.isFinite(width) || width < 30 || width > 60) return;
  workspace.style.setProperty("--gc-workspace-leading", width + "%");
  widthControl.setAttribute("aria-valuetext", width + " percent");
  document.querySelector("#workspace-width-value").textContent = width + "%";
}
function syncLayout() {
  const split = getComputedStyle(workspace).gridTemplateColumns.trim().split(/\s+/).length > 1;
  if (!split && controls.contains(document.activeElement)) filter.focus();
  controls.hidden = !split;
}
widthControl.addEventListener("input", updateWidth);
document.querySelector("#workspace-reset").addEventListener("click",()=>{
  widthControl.value = "40";updateWidth();
});
updateWidth();
syncLayout();
if (typeof ResizeObserver === "function") new ResizeObserver(syncLayout).observe(wrapper);
window.addEventListener("resize",syncLayout);

// Density changes spacing only, never selection, type size or metadata.
const density = document.querySelector("#density");
function applyDensity() {
  if (["comfortable","compact"].includes(density.value)) document.querySelector("#files").dataset.gcDensity=density.value;
}
density.addEventListener("change",applyDensity);
applyDensity();
document.querySelector("#density-control").hidden=false;
