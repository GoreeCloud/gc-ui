import { defineCustomElements, initToggleGroup } from "../src/index.js";
import { createAttachmentSelection } from "../src/attachment-selection.js";
import { initActionMenu } from "../src/menu.js";
defineCustomElements();
const params=new URLSearchParams(location.search);
const families=["buttons","composers","search","menus","styles","toolbars"];
const family=families.includes(params.get("family"))?params.get("family"):"buttons";
document.querySelector("#family").value=family;
document.querySelector("#theme").value=document.documentElement.dataset.gcTheme;
const work=document.querySelector("#work"),status=document.querySelector("#status");
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const icon=name=>{const n=el("gc-icon");n.setAttribute("name",name);n.setAttribute("aria-hidden","true");return n};
const button=(label,classes="",glyph)=>{const b=el("button","gc-button gc-family-button "+classes);b.type="button";if(glyph)b.append(icon(glyph));if(label)b.append(el("span","",label));return b};
const announce=text=>{status.textContent=text};
function example(title,desc,control){const section=el("section","example");const label=el("div");label.append(el("h3","gc-heading",title),el("p","gc-support",desc));section.append(label,control);work.append(section)}
const titles={buttons:"Action hierarchy",composers:"Writing and creation",search:"Find and filter",menus:"Contextual actions",styles:"Semantic materials",toolbars:"Workspace toolbars"};
document.querySelector("#section-title").textContent=titles[family];
function actionMenu(trigger,menu,onSelect){
 if(typeof menu.showPopover==="function")return initActionMenu(trigger,menu,{onSelect});
 menu.removeAttribute("popover");menu.removeAttribute("role");menu.hidden=true;
 trigger.setAttribute("aria-expanded","false");
 const close=()=>{menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus()};
 const open=()=>{menu.hidden=false;trigger.setAttribute("aria-expanded","true");menu.querySelector("button")?.focus()};
 trigger.onclick=()=>menu.hidden?open():close();
 for(const item of menu.querySelectorAll("button")){item.removeAttribute("role");item.onclick=()=>{onSelect(item);close()}}
 return {open,openAt:open,close};
}
function makeMenu(name,items){
 const menu=el("div","gc-menu gc-family-menu gc-family-menu--compact");menu.setAttribute("popover","auto");menu.setAttribute("role","menu");menu.setAttribute("aria-label",name);
 for(const [action,glyph] of items){const b=el("button","gc-menu__item");b.type="button";b.setAttribute("role","menuitem");b.dataset.action=action;b.append(icon(glyph),el("span","",action));menu.append(b)}
 return menu;
}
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
 const splitBlock=el("div","local-action-stack"),split=el("div","gc-split-action");split.setAttribute("role","group");split.setAttribute("aria-label","Draft actions");
 const main=button("Preview draft","gc-family-button--pill","eye"),more=button("","gc-family-button--pill gc-family-button--icon","chevronDown");more.setAttribute("aria-label","More draft actions");
 const options=makeMenu("More draft actions",[["Inspect draft","info"],["New blank draft","plus"]]);options.id="split-draft-menu";
 main.onclick=actions.Preview;split.append(main,more);splitBlock.append(split,options);example("Split action","Primary action and independent alternative menu.",splitBlock);
 actionMenu(more,options,item=>item.dataset.action==="Inspect draft"?actions.Inspect():raised.click());

}
if(family==="composers"){
 for(const [kind,title,hint,action] of [["chat","Message","Short conversational draft","Preview message"],["prompt","AI prompt","Multi-line instruction draft","Preview prompt"],["email","Correspondence","Recipient, subject and body","Preview email"],["note","Note","Capture a local note","Save local note"],["media","Media draft","Select local files without uploading","Preview media draft"],["reply","Contextual reply","Keep the original message visible","Preview reply"]]){
  const form=el("form","gc-composer-family gc-composer-family--"+kind);
  if(kind==="email")for(const [label,type] of [["Recipient","email"],["Subject","text"]]){const l=el("label","",label);const i=el("input");i.type=type;i.required=true;l.append(i);form.append(l)}
  if(kind==="reply"){const quote=el("div","gc-reply-context");quote.append(el("strong","","Design team"),el("p","gc-support","Can you review the navigation proposal?"));form.append(quote)}
  const l=el("label","",kind==="email"?"Body":title);const input=el("textarea");input.required=true;input.rows=kind==="chat"?2:3;input.maxLength=4000;l.append(input);form.append(l);
  if(kind==="note"){
   const tools=el("div","gc-composer-format");tools.setAttribute("role","group");tools.setAttribute("aria-label","Markdown formatting");
   for(const [label,prefix,suffix] of [["Bold","**","**"],["Italic","_","_"],["Code","`","`"]]){
    const b=button(label,"gc-button--quiet");b.onclick=()=>{
     const start=input.selectionStart,end=input.selectionEnd,selected=input.value.slice(start,end);
     if(input.value.length+prefix.length+suffix.length>input.maxLength){announce("Formatting exceeds draft limit.");return}
     input.setRangeText(prefix+selected+suffix,start,end,"select");input.focus();input.setSelectionRange(start+prefix.length,end+prefix.length);
     input.dispatchEvent(new Event("input",{bubbles:true}));
    };tools.append(b);
   }
   form.append(tools,el("p","gc-support","Markdown source editing; preview remains plain text."));
  }
  const draftOutput=el("div","local-preview");draftOutput.hidden=true;draftOutput.setAttribute("aria-label",title+" preview");
  const invalidatePreview=()=>{if(!draftOutput.hidden){draftOutput.hidden=true;draftOutput.textContent="";announce(title+" changed. Preview again to see the current draft.")}};
  let attachments;
  if(kind==="media"){
   attachments=createAttachmentSelection();
   const fileLabel=el("label","","Add local attachments");const picker=el("input");picker.type="file";picker.multiple=true;fileLabel.append(picker);
   const list=el("ul","gc-attachment-list"),feedback=el("p","gc-support","Up to five files, 10 MiB total. Added files appear below. No upload.");feedback.setAttribute("role","status");
   const clear=button("Remove all attachments","gc-button--quiet gc-family-button--pill","trash");clear.hidden=true;
   const render=()=>{
    const selected=attachments.snapshot();
    clear.hidden=selected.length===0;
    list.replaceChildren(...selected.map((item,index)=>{
     const row=el("li"),remove=button("","gc-button--quiet gc-family-button--icon","close");
     remove.setAttribute("aria-label","Remove "+item.name);
     remove.onclick=()=>{
      attachments.remove(item.id);invalidatePreview();render();
      const remaining=[...list.querySelectorAll("button")];(remaining[Math.min(index,remaining.length-1)]??picker).focus();
      feedback.textContent="Attachment removed. "+attachments.snapshot().length+" remaining.";
     };
     row.append(icon("file"),el("span","",item.name+" · "+item.size+" bytes"),remove);return row;
    }));
   };
   clear.onclick=()=>{attachments.clear();invalidatePreview();render();picker.focus();feedback.textContent="All attachments removed."};
   picker.onchange=()=>{const before=attachments.snapshot().length,result=attachments.add(picker.files);picker.value="";if(result.items.length!==before)invalidatePreview();render();feedback.textContent=result.items.length+" retained below; "+result.rejected+" skipped (duplicate or limit)."};
   form.append(fileLabel,feedback,list,clear);
  }
  const actions=el("div","gc-composer-family__actions"),count=el("span","","0 characters");const submit=button(action,"gc-family-button--pill",kind==="note"?"check":"eye");submit.type="submit";actions.append(count,submit);form.append(actions,draftOutput);
  input.addEventListener("input",()=>count.textContent=input.value.length+" characters");
  form.addEventListener("input",event=>{if(event.target.type!=="file")invalidatePreview()});
  form.addEventListener("submit",e=>{e.preventDefault();if(!input.value.trim()){input.focus();announce("Enter a draft first.");return}draftOutput.hidden=false;const headers=[...form.querySelectorAll("input:not([type=file])")].map(i=>i.value);draftOutput.textContent=[...headers,input.value,...(attachments?.snapshot().map(a=>"Local attachment: "+a.name)??[])].join("\n");announce(title+" retained in this page only; "+input.value.length+" characters. Nothing sent.");});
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
  let composing=false;
  input.addEventListener("compositionstart",()=>composing=true);
  input.addEventListener("compositionend",()=>{composing=false;update()});
  input.addEventListener("input",event=>{if(!composing&&!event.isComposing)update()});
  scope?.addEventListener("change",()=>{if(!composing)update()});
  clear.onclick=()=>{input.value="";composing=false;update();input.focus()};
  form.onsubmit=e=>{e.preventDefault();if(!composing)update()};
  block.append(form,result,list);update();example(title,desc,block);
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
 const context=el("div","local-action-stack"),row=el("div","gc-context-target"),label=el("span","","Release checklist · Active"),trigger=button("Actions","gc-button--outline gc-family-button--pill","more"),menu=makeMenu("Release checklist actions",[["Archive","folder"],["Restore","sync"]]);menu.id="selection-context-menu";
 row.append(icon("file"),label,trigger);context.append(row,menu);example("Selection context menu","Right-click the item or use its visible Actions button.",context);
 let archived=false;
 const refreshContext=()=>{label.textContent="Release checklist · "+(archived?"Archived":"Active");for(const item of menu.querySelectorAll("button"))item.disabled=(item.dataset.action==="Archive")===archived};
 refreshContext();
 const controller=actionMenu(trigger,menu,item=>{archived=item.dataset.action==="Archive";refreshContext();announce(label.textContent)});
 row.addEventListener("contextmenu",event=>{event.preventDefault();if(event.button===2)controller.openAt(event.clientX,event.clientY);else controller.open()});
 trigger.addEventListener("keydown",event=>{if(event.key==="ContextMenu"||(event.shiftKey&&event.key==="F10")){event.preventDefault();controller.open()}});
}
if(family==="styles"){
 for(const [kind,title,desc] of [["solid","Solid","Primary readable surface"],["tonal","Tonal","Secondary emphasis"],["outline","Outline","Boundaries without added elevation"],["quiet","Quiet","Low emphasis on the canvas"],["lens","Lens","Selective translucent depth with opaque fallback"]]){
  const control=el("div","gc-family-material gc-family-material--"+kind);const b=button("Inspect material","gc-button--quiet","info");b.onclick=()=>{const computed=getComputedStyle(control);announce(title+" material selected: "+computed.backgroundColor+"; backdrop "+computed.backdropFilter+".")};control.append(b);example(title,desc,control);
 }
}
if(family==="toolbars"){
 const inline=el("div","local-action-stack"),bar=el("div","gc-family-toolbar gc-family-toolbar--inline");
 bar.setAttribute("role","group");bar.setAttribute("aria-label","Document tools");
 const editor=el("textarea","gc-textarea");editor.setAttribute("aria-label","Toolbar sample document");editor.rows=3;editor.value="Project brief";
 const undo=button("Undo","gc-button--quiet","arrowLeft"),append=button("Add line","gc-button--quiet","plus");
 let history=[];undo.disabled=true;
 append.onclick=()=>{history.push(editor.value);editor.value+="\nNew section";undo.disabled=false;editor.focus();announce("Section added locally.")};
 undo.onclick=()=>{if(!history.length)return;editor.value=history.pop();undo.disabled=!history.length;editor.focus();announce("Last addition undone.")};
 editor.addEventListener("input",()=>{history=[];undo.disabled=true});
 bar.append(append,undo);inline.append(bar,editor);example("Inline document toolbar","Document editing without a separate floating surface.",inline);
 const float=el("div","local-action-stack"),dock=el("div","gc-family-toolbar gc-family-toolbar--floating");
 dock.setAttribute("role","toolbar");dock.setAttribute("aria-label","Workspace view");
 const items=el("ul","local-view");for(const name of ["Project brief","Design notes","Release checklist"])items.append(el("li","",name));
 for(const [name,glyph] of [["List","list"],["Grid","grid"]]){const b=button(name,"gc-button--quiet gc-family-button--pill",glyph);b.setAttribute("aria-pressed",String(name==="List"));dock.append(b)}
 initToggleGroup(dock,{onChange:b=>{items.dataset.view=b.textContent.toLowerCase();announce(b.textContent+" workspace view selected.")}});
 float.append(dock,items);example("Floating view toolbar","Compact, inset toolbar with roving keyboard focus.",float);
 const context=el("div","local-action-stack"),selection=el("div","gc-family-toolbar gc-family-toolbar--contextual"),list=el("div","gc-toolbar-selection");
 selection.setAttribute("role","group");selection.setAttribute("aria-label","Selection actions");
 const count=el("span","gc-support","0 selected"),archive=button("Archive selected","gc-family-button--pill","folder"),clear=button("Clear","gc-button--quiet","close");
 selection.append(count,archive,clear);
 for(const name of ["Release notes","Design reference","Project brief"]){const label=el("label","gc-toolbar-selection__row");const check=el("input");check.type="checkbox";check.setAttribute("aria-label","Select "+name);label.append(check,el("span","",name));list.append(label)}
 const update=()=>{const checked=list.querySelectorAll("input:checked");count.textContent=checked.length+" selected";archive.disabled=clear.disabled=!checked.length};
 list.addEventListener("change",update);
 clear.onclick=()=>{for(const c of list.querySelectorAll("input"))c.checked=false;update();list.querySelector("input:not(:disabled)")?.focus()};
 archive.onclick=()=>{const checked=[...list.querySelectorAll("input:checked")];for(const c of checked){c.checked=false;c.disabled=true;c.parentElement.querySelector("span").textContent+=" · Archived"}update();list.querySelector("input:not(:disabled)")?.focus();announce(checked.length+" sample items archived locally.")};
 update();context.append(selection,list);example("Contextual selection toolbar","Batch actions reflect the current selection; no external changes.",context);
}
document.body.dataset.familyReady="true";
