import { defineCustomElements } from "../src/index.js";
import { initActionMenu } from "../src/menu.js";
defineCustomElements();
const params=new URLSearchParams(location.search);
const families=["buttons","composers","search","menus","styles"];
const family=families.includes(params.get("family"))?params.get("family"):"buttons";
document.querySelector("#family").value=family;
document.querySelector("#theme").value=document.documentElement.dataset.gcTheme;
const work=document.querySelector("#work"),status=document.querySelector("#status");
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const icon=name=>{const n=el("gc-icon");n.setAttribute("name",name);n.setAttribute("aria-hidden","true");return n};
const button=(label,classes="",glyph)=>{const b=el("button","gc-button gc-family-button "+classes);b.type="button";if(glyph)b.append(icon(glyph));if(label)b.append(el("span","",label));return b};
const announce=text=>{status.textContent=text};
function example(title,desc,control){const section=el("section","example");const label=el("div");label.append(el("h3","gc-heading",title),el("p","gc-support",desc));section.append(label,control);work.append(section)}
const titles={buttons:"Action hierarchy",composers:"Writing and creation",search:"Find and filter",menus:"Contextual actions",styles:"Semantic materials"};
document.querySelector("#section-title").textContent=titles[family];
if(family==="buttons"){
 const a=el("div","gc-cluster"), panel=el("div","local-action-panel"), controls=el("div","local-action-stack");
 const draft=el("textarea","gc-textarea");draft.setAttribute("aria-label","Local draft");draft.rows=2;panel.hidden=true;
 const preview=el("p","local-preview");preview.hidden=true;panel.append(draft,preview);controls.append(a,panel);
 const actions={Create:()=>{panel.hidden=false;preview.hidden=true;draft.focus();announce("Local draft editor opened.")},Preview:()=>{panel.hidden=false;preview.hidden=false;preview.textContent=draft.value.trim()||"No draft text yet.";announce("Local draft preview displayed.")},Inspect:()=>{panel.hidden=false;preview.hidden=false;preview.textContent=draft.value.length+" characters in the local draft.";announce("Local draft details displayed.")},Dismiss:()=>{panel.hidden=true;announce("Editor hidden; local draft retained.")}};
 for(const [label,cls,glyph] of [["Create","gc-family-button--pill","plus"],["Preview","gc-button--secondary gc-family-button--soft","eye"],["Inspect","gc-button--outline","info"],["Dismiss","gc-button--quiet","close"]]){
  const b=button(label,cls,glyph);b.onclick=actions[label];a.append(b);
 }
 example("Action priority","Filled, tonal, outline and quiet treatments.",controls);
 const viewBlock=el("div","local-action-stack"),view=el("ul","local-view");for(const name of ["Project brief","Design notes","Release checklist"])view.append(el("li","",name));const group=el("div","gc-action-cluster");group.setAttribute("role","group");group.setAttribute("aria-label","Local view controls");
 for(const [name,glyph] of [["List","list"],["Grid","grid"]]){const b=button("","gc-button--quiet gc-family-button--icon",glyph);b.setAttribute("aria-label",name+" view");b.setAttribute("aria-pressed",String(name==="List"));b.onclick=()=>{for(const x of group.querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));view.dataset.view=name.toLowerCase();announce(name+" view selected.")};group.append(b)}
 viewBlock.append(group,view);example("Grouped icon toggles","Exclusive selection, named glyphs and visible pressed state.",viewBlock);
 const raised=button("New draft","gc-family-button--raised","edit");raised.onclick=()=>{panel.hidden=false;draft.value="";preview.hidden=true;draft.focus();announce("New blank local draft opened.")};example("Elevated action","Reserved for a meaningful creation action.",raised);
}
if(family==="composers"){
 for(const [kind,title,hint,action] of [["chat","Message","Short conversational draft","Preview message"],["prompt","AI prompt","Multi-line instruction draft","Preview prompt"],["email","Correspondence","Recipient, subject and body","Preview email"],["note","Note","Capture a local note","Save local note"]]){
  const form=el("form","gc-composer-family gc-composer-family--"+kind);
  if(kind==="email")for(const [label,type] of [["Recipient","email"],["Subject","text"]]){const l=el("label","",label);const i=el("input");i.type=type;i.required=true;l.append(i);form.append(l)}
  const l=el("label","",kind==="email"?"Body":title);const input=el("textarea");input.required=true;input.rows=kind==="chat"?2:3;input.maxLength=4000;l.append(input);form.append(l);
  const draftOutput=el("div","local-preview");draftOutput.hidden=true;draftOutput.setAttribute("aria-label",title+" preview");
  const actions=el("div","gc-composer-family__actions"),count=el("span","","0 characters");const submit=button(action,"gc-family-button--pill",kind==="note"?"check":"eye");submit.type="submit";actions.append(count,submit);form.append(actions,draftOutput);
  input.addEventListener("input",()=>count.textContent=input.value.length+" characters");
  form.addEventListener("submit",e=>{e.preventDefault();if(!input.value.trim()){input.focus();announce("Enter a draft first.");return}draftOutput.hidden=false;const headers=[...form.querySelectorAll("input")].map(i=>i.value);draftOutput.textContent=[...headers,input.value].join("\n");announce(title+" retained in this page only; "+input.value.length+" characters. Nothing sent.");});
  example(title,hint,form);
 }
}
if(family==="search"){
 const entries=[["Project brief","Documents"],["Design notes","Documents"],["Family album","Media"],["Release checklist","Documents"],["Launch video","Media"]];
 for(const [kind,title,desc] of [["pill","Global-style search","Search the local sample catalogue."],["inline","Inline filter","Narrow the visible items in place."],["scoped","Scoped search","Combine a text query with a category."]]){
  const block=el("div"),form=el("form","gc-search-family gc-search-family--"+kind);form.setAttribute("role","search");form.setAttribute("aria-label",title);
  const input=el("input");input.type="search";input.placeholder="Find items";input.setAttribute("aria-label",title);
  form.append(icon("search"),input);
  let scope;if(kind==="scoped"){scope=el("select");scope.setAttribute("aria-label","Category");for(const name of ["All","Documents","Media"]){const option=el("option","",name);scope.append(option)}form.append(scope)}
  const clear=button("","gc-button--quiet gc-family-button--icon","close");clear.setAttribute("aria-label","Clear "+title.toLowerCase());form.append(clear);
  const list=el("ul","local-results"),result=el("p","gc-support");result.setAttribute("role","status");
  const update=()=>{const query=input.value.trim().toLowerCase();const matches=entries.filter(([name,category])=>name.toLowerCase().includes(query)&&(!scope||scope.value==="All"||scope.value===category));list.replaceChildren(...matches.map(([name,category])=>el("li","",name+" · "+category)));result.textContent=matches.length+" matching items";};
  input.addEventListener("input",update);scope?.addEventListener("change",update);clear.onclick=()=>{input.value="";update();input.focus()};form.onsubmit=e=>{e.preventDefault();update()};block.append(form,result,list);update();example(title,desc,block);
 }
}
if(family==="menus"){
 for(const [kind,title,desc] of [["compact","Compact menu","Short action labels and clear glyphs."],["descriptive","Descriptive menu","Explain less familiar actions."],["grouped","Grouped context menu","Separate related action groups."]]){
  const block=el("div","local-action-stack"), sample=el("p","gc-support","Project brief · Active"), trigger=button(title,"gc-button--outline gc-family-button--pill","more");const menu=el("div","gc-menu gc-family-menu gc-family-menu--"+kind);menu.setAttribute("popover","auto");menu.setAttribute("role","menu");menu.setAttribute("aria-label",title);
  const data=[["Inspect","info","View local sample details"],["Rename","edit","Prepare a local name change"],["Archive","folder","Mark sample for local archive"]];
  let parent=menu;
  for(const [index,[name,glyph,detail]] of data.entries()){
   if(kind==="grouped"&&(index===0||index===2)){parent=el("div");parent.setAttribute("role","group");parent.setAttribute("aria-label",index===0?"Item actions":"Organization");menu.append(parent)}
   const item=el("button","gc-menu__item");item.type="button";item.setAttribute("role","menuitem");item.dataset.action=name;item.append(icon(glyph));const label=el("span","",name);if(kind==="descriptive")label.append(el("small","",detail));item.append(label);parent.append(item);
  }
  const rename=el("input","gc-input");rename.setAttribute("aria-label","New local sample name");rename.value="Project brief";rename.hidden=true;
  const commit=button("Apply name","gc-button--secondary","check");commit.hidden=true;let name="Project brief",archived=false;
  const refresh=()=>{sample.textContent=name+" · "+(archived?"Archived":"Active")};
  commit.onclick=()=>{if(!rename.value.trim())return;name=rename.value.trim();rename.hidden=commit.hidden=true;refresh();announce("Local sample renamed.")};
  const selectAction=item=>{const action=item.dataset.action;if(action==="Inspect"){sample.textContent=name+" · "+(archived?"Archived":"Active")+" · Local document"}else if(action==="Rename"){rename.hidden=commit.hidden=false}else if(action==="Archive"){archived=true;refresh()}announce(action+" selected for local sample.")};
  block.append(trigger,menu,sample,rename,commit);example(title,desc,block);
  if(typeof menu.showPopover==="function"){initActionMenu(trigger,menu,{onSelect:selectAction});}
  else {menu.removeAttribute("popover");menu.removeAttribute("role");menu.hidden=true;trigger.onclick=()=>{menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden))};for(const item of menu.querySelectorAll("button")){item.removeAttribute("role");item.onclick=()=>{selectAction(item);menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus()}}}
 }
}
if(family==="styles"){
 for(const [kind,title,desc] of [["solid","Solid","Primary readable surface"],["tonal","Tonal","Secondary emphasis"],["outline","Outline","Boundaries without added elevation"],["quiet","Quiet","Low emphasis on the canvas"],["lens","Lens","Selective translucent depth with opaque fallback"]]){
  const control=el("div","gc-family-material gc-family-material--"+kind);const b=button("Inspect material","gc-button--quiet","info");b.onclick=()=>{const computed=getComputedStyle(control);announce(title+" material selected: "+computed.backgroundColor+"; backdrop "+computed.backdropFilter+".")};control.append(b);example(title,desc,control);
 }
}
document.body.dataset.familyReady="true";
