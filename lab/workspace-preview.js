import {defineCustomElements,initActionMenu,initToggleGroup} from "../src/index.js";
import {initAdaptivePane} from "./adaptive-pane.js";
defineCustomElements();
const params=new URLSearchParams(location.search);
let theme=document.documentElement.dataset.gcTheme;
const routes=[["files","Files","folder"],["recent","Recent","clock"],["archive","Archive","folder"]];
let current=routes.find(r=>r[0]===params.get("view"))??routes[0];
const $=s=>document.querySelector(s),make=(tag,cls="",text="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const glyph=name=>{const n=make("gc-icon");n.setAttribute("name",name);n.setAttribute("aria-hidden","true");return n};
const url=view=>"?"+new URLSearchParams({view,theme});
for(const [id,label,icon] of routes){const a=make("a");a.href=url(id);a.dataset.view=id;if(id===current[0])a.setAttribute("aria-current","page");a.append(glyph(icon),make("span","",label));$("#destinations").append(a)}
$("#destination").textContent=current[1];
function setAppearance(mode,writeHistory=true){
 theme=mode==="dark"?"dark":"light";
 document.documentElement.dataset.gcTheme=theme;
 const next=theme==="dark"?"Light":"Dark";$("#appearance").textContent=next;$("#appearance").setAttribute("aria-label",next+" appearance");
 for(const a of $("#destinations").querySelectorAll("a"))a.href=url(a.dataset.view);
 if(writeHistory)history.replaceState(null,"",url(current[0]));
}
setAppearance(theme,false);
$("#appearance").onclick=()=>setAppearance(theme==="dark"?"light":"dark");
const records=[
 {id:"brief",name:"Project brief",type:"Planning document",description:"Objectives and constraints for the next workspace increment.",recent:true,archived:false,note:""},
 {id:"design",name:"Design reference",type:"Design document",description:"Interaction requirements and component selection.",recent:true,archived:false,note:""},
 {id:"release",name:"Release checklist",type:"Engineering document",description:"Verification steps for a future qualified release.",recent:false,archived:false,note:""},
 {id:"old",name:"Previous concept",type:"Archived document",description:"A retired reference retained for comparison.",recent:false,archived:true,note:""}
];
let selected=null,last=null,composing=false;
const list=$("#documents"),query=$("#query"),draft=$("#draft"),status=$("#status"),details=$("#details"),undo=$("#undo");
const visible=()=>records.filter(r=>(current[0]==="archive"?r.archived:!r.archived&&(current[0]!=="recent"||r.recent))&&r.name.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase()));
const announce=t=>status.textContent=t;
const returnTarget=()=>selected&&list.querySelector('[data-id="'+selected.id+'"]');
const pane=initAdaptivePane({primary:$(".atlas-library"),detail:$(".atlas-inspector"),back:$("#back-results"),heading:$("#document-name"),returnTarget,fallback:query,beforeHideDetail:()=>{if($("#document-menu").matches(":popover-open"))$("#document-menu").hidePopover();}});
function selectRoute(id,writeHistory=true){
 const route=routes.find(r=>r[0]===id);if(!route)return;
 if(writeHistory&&current!==route)history.pushState(null,"",url(id));
 current=route;$("#destination").textContent=route[1];
 for(const a of $("#destinations").querySelectorAll("a")){if(a.dataset.view===id)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
 const recover=$(".atlas-split").contains(document.activeElement);
 pane.showPrimary();query.value="";composing=false;inspect(visible()[0]);render();if(recover)query.focus();announce(route[1]+" · local workspace");
}
$("#destinations").addEventListener("click",e=>{
 const a=e.target.closest("a[data-view]");if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();selectRoute(a.dataset.view);
});
addEventListener("popstate",()=>{
 const route=new URLSearchParams(location.search);
 setAppearance(route.get("theme"),false);
 selectRoute(route.get("view")??"files",false);
});
function inspect(r){
 selected=r??null;details.hidden=!r;pane.setAvailable(Boolean(r));
 $("#document-name").textContent=r?.name??"Select a document";
 $("#description").textContent=r?.description??"Choose a row to inspect it.";
 draft.value=r?.draft??r?.note??"";$("#characters").textContent=draft.value.length+" characters";
 $("#saved-note").textContent=r?.note?"Saved locally: "+r.note:"No saved note.";if(r&&(r.draft??r.note)!==r.note)$("#saved-note").textContent="Unsaved changes. "+$("#saved-note").textContent;
 for(const item of $("#document-menu").querySelectorAll("button"))item.disabled=!r||(item.dataset.action==="archive")===r.archived;
}
function render(focusId){
 const rows=visible();if(!rows.includes(selected))inspect(null);
 list.replaceChildren(...rows.map(r=>{
  const li=make("li"),b=make("button","gc-button gc-button--quiet gc-family-button atlas-row");
  b.type="button";b.dataset.id=r.id;b.setAttribute("aria-pressed",String(r===selected));
  const label=make("span");label.append(make("strong","",r.name),make("small","gc-support",r.type));b.append(glyph("file"),label);
  b.onclick=()=>{inspect(r);for(const x of list.querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));pane.showDetail()};li.append(b);return li;
 }));
 $("#result-count").textContent=rows.length+(rows.length===1?" document":" documents");
 const empty=$("#empty-results");empty.hidden=rows.length>0;
 empty.textContent=query.value.trim()?"No matching documents. Clear or change the search.":"No documents in this view.";
 if(focusId)list.querySelector('[data-id="'+focusId+'"]')?.focus();
 undo.hidden=!last;
}
function changeArchive(value){
 if(!selected||selected.archived===value)return;
 const r=selected;last={r,archived:r.archived};r.archived=value;
 render();announce(r.name+(value?" archived locally.":" restored locally."));undo.focus();
}
const actionMenu=initActionMenu($("#actions"),$("#document-menu"),{onSelect:item=>{actionMenu.close(false);changeArchive(item.dataset.action==="archive")}});
undo.onclick=()=>{if(!last)return;pane.showPrimary();const {r,archived}=last;last=null;r.archived=archived;inspect(r);render(r.id);if(!visible().includes(r))query.focus();announce("Archive change undone locally.")};
draft.addEventListener("input",()=>{if(selected){selected.draft=draft.value;$("#saved-note").textContent=(selected.draft!==selected.note?"Unsaved changes. ":"")+(selected.note?"Saved locally: "+selected.note:"No saved note.")}$("#characters").textContent=draft.value.length+" characters"});
$("#note").onsubmit=e=>{e.preventDefault();if(!selected)return;selected.note=draft.value;selected.draft=draft.value;$("#saved-note").textContent=selected.note?"Saved locally: "+selected.note:"No saved note.";announce("Note saved in this page only.")};
query.addEventListener("compositionstart",()=>composing=true);query.addEventListener("compositionend",()=>{composing=false;render()});query.addEventListener("input",e=>{if(!composing&&!e.isComposing)render()});query.form.onsubmit=e=>{e.preventDefault();if(!composing)render()};$("#clear").onclick=()=>{query.value="";composing=false;render();query.focus()};
initToggleGroup($(".gc-family-toolbar"),{onChange:b=>{list.dataset.density=b.dataset.density}});
inspect(visible()[0]);render();document.body.dataset.workspaceReady="true";
