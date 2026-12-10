// Fictional correspondence; no accounts, persistence, network or external actions.
import { initCommandPalette } from "../src/commands.js";
import { createWorkspaceLayoutPolicy, clampPane as clamp } from "./adaptive-workspace-layout.js";
const byId=id=>document.getElementById(id);
const folders=Object.freeze({
  inbox:[
    {id:"garden",sender:"Morgan",subject:"Garden journal",date:"Dec 10 · 09:15",body:["The seed list is ready for our next garden planning session.","Bring your notes and we can choose what to plant."]},
    {id:"library",sender:"Casey",subject:"Library visit",date:"Dec 9 · 14:20",body:["The reading room is open this weekend.","Would you like to review the collection together?"]},
    {id:"walk",sender:"Riley",subject:"Weekend walk",date:"Dec 8 · 10:30",body:["I saved a short walking route for our weekend outing."]}
  ],
  archive:[
    {id:"recipes",sender:"Avery",subject:"Recipe index",date:"Dec 4 · 16:05",body:["The seasonal recipes have been organized."]},
    {id:"photos",sender:"Jordan",subject:"Photo selection",date:"Dec 2 · 11:00",body:["The sample album selection is complete."]}
  ]
});
const workspace=byId("cw-workspace"), nav=byId("cw-nav"), list=byId("cw-list"), detail=byId("cw-detail");
const picker=byId("cw-folder"), folderControl=byId("cw-folder-control"), back=byId("cw-back");
const subject=byId("cw-subject"), messages=byId("cw-messages");
const medium=matchMedia("(min-width:48rem)"), wide=matchMedia("(min-width:72rem)");
const selection={inbox:"garden",archive:"recipes"};
let folder="inbox", view="list", sidebarCollapsed=false, focusReading=false;
let preFocusView="list", inspectorOpen=false;
const inspector=byId("cw-inspector"), inspectorToggle=byId("cw-inspector-toggle");
function renderInspector(){
  const visible=inspectorOpen&&!focusReading&&!detail.hidden;
  inspector.hidden=!visible;
  inspectorToggle.hidden=focusReading;
  inspectorToggle.setAttribute("aria-expanded",String(visible));
  inspectorToggle.textContent=visible?"Hide details":"Details";
  inspectorToggle.setAttribute("aria-label",visible?"Hide message details":"Message details");
}
function setInspector(open){
  if(focusReading||detail.hidden)return;
  inspectorOpen=open;renderInspector();refreshProfile();
  if(open)byId("cw-inspector-title").focus();
  else inspectorToggle.focus();
}
inspectorToggle.addEventListener("click",()=>setInspector(!inspectorOpen));
byId("cw-inspector-close").addEventListener("click",()=>setInspector(false));
const sidebarToggle=byId("cw-sidebar-toggle"), focusToggle=byId("cw-focus-toggle");
const limits=Object.freeze({nav:Object.freeze([192,240,288]),list:Object.freeze([256,320,384])});
const preferred={nav:240,list:320};
const layoutPolicy=createWorkspaceLayoutPolicy({limits,readerMin:320,divider:12});
const requestedMode=()=>focusReading?"reader":wide.matches&&!sidebarCollapsed?"three":medium.matches?"split":"compact";
const geometry=()=>layoutPolicy.resolve({inlineSize:workspace.clientWidth,requestedMode:requestedMode(),preferred});
const showNav=()=>geometry().showNav;
const showSplit=()=>geometry().showSplit;
const canShowSidebar=()=>wide.matches&&workspace.clientWidth>=layoutPolicy.minimum.three;
const activeMessage=()=>folders[folder].find(m=>m.id===selection[folder]);
const previous=byId("cw-previous"), next=byId("cw-next"), actionStatus=byId("cw-action-status");
const density=byId("cw-density");
function renderActions(){
  const index=folders[folder].indexOf(activeMessage());
  previous.setAttribute("aria-disabled",String(index===0));
  next.setAttribute("aria-disabled",String(index===folders[folder].length-1));
}
function stepMessage(delta){
  if(focusReading||detail.hidden)return;
  const items=folders[folder], index=items.indexOf(activeMessage())+delta;
  if(index<0||index>=items.length)return;
  selection[folder]=items[index].id;view="detail";renderMessage();
  actionStatus.textContent="Message "+(index+1)+" of "+items.length+": "+items[index].subject;
}
previous.addEventListener("click",()=>stepMessage(-1));
next.addEventListener("click",()=>stepMessage(1));
density.addEventListener("change",()=>{
  if(["compact","standard","comfortable"].includes(density.value)){workspace.dataset.density=density.value;refreshProfile();}
});
workspace.dataset.density="standard";
const selectedRow=()=>messages.querySelector('[aria-pressed="true"]');
function renderMessage(){
  const m=activeMessage();
  actionStatus.textContent="";
  renderActions();
  refreshCommandContext();
  subject.textContent=m.subject;
  byId("cw-sender").textContent=m.sender;
  byId("cw-date").textContent=m.date;
  byId("cw-inspector-folder").textContent=picker.selectedOptions[0].textContent;
  byId("cw-inspector-position").textContent=(folders[folder].indexOf(m)+1)+" of "+folders[folder].length;
  byId("cw-inspector-paragraphs").textContent=String(m.body.length);
  byId("cw-body").replaceChildren(...m.body.map(text=>{
    const p=document.createElement("p");p.textContent=text;return p;
  }));
  for(const button of messages.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.message===m.id));
}
function renderFolder(){
  picker.value=folder;
  byId("cw-list-title").textContent=picker.selectedOptions[0].textContent;
  byId("cw-count").textContent=folders[folder].length+" messages";
  for(const button of nav.querySelectorAll("[data-folder]"))button.setAttribute("aria-pressed",String(button.dataset.folder===folder));
  messages.replaceChildren(...folders[folder].map(m=>{
    const row=document.createElement("li"), button=document.createElement("button");
    button.type="button";button.className="gc-button gc-button--quiet gc-compose-row-action cw-row";button.dataset.message=m.id;
    for(const [tag,text,cls] of [["strong",m.sender,""],["span",m.subject,""],["span",m.date,"gc-support"]]){
      const element=document.createElement(tag);element.textContent=text;element.className=cls;button.append(element);
    }
    row.append(button);return row;
  }));
  renderMessage();
}
function renderLayout(preserveFocus=true){
  const active=document.activeElement;
  if(drag?.handle.hidden||(drag?.kind==="nav"&&!showNav())||(drag?.kind==="list"&&!showSplit()))cancelDrag();
  if(preserveFocus&&!showSplit()&&!focusReading){
    if(list.contains(active))view="list";
    else if(detail.contains(active))view="detail";
  }
  // Unhide the target before moving focus; width controls are separate from content.
  nav.hidden=!showNav();
  folderControl.hidden=showNav()||focusReading;
  list.hidden=focusReading||(!showSplit()&&view==="detail");
  detail.hidden=!focusReading&&!showSplit()&&view==="list";
  back.hidden=showSplit()||focusReading;
  byId("cw-nav-controls").hidden=!showNav();
  byId("cw-list-controls").hidden=!showSplit();
  byId("cw-nav-divider").hidden=!showNav();
  byId("cw-list-divider").hidden=!showSplit();
  sidebarToggle.hidden=!canShowSidebar()||focusReading;
  byId("cw-profile").hidden=focusReading;
  sidebarToggle.setAttribute("aria-expanded",String(showNav()));
  sidebarToggle.textContent=sidebarCollapsed?"Show sidebar":"Hide sidebar";
  focusToggle.setAttribute("aria-pressed",String(focusReading));
  focusToggle.textContent=focusReading?"Exit focus reading":"Focus reading";
  workspace.dataset.layout=geometry().mode;
  renderInspector();
  refreshCommandContext();
  byId("cw-message-actions").hidden=focusReading;
  if(focusReading||detail.hidden)actionStatus.textContent="";
  applyWidths();
  if(!preserveFocus)return;
  if(focusReading){
    if(nav.contains(active)||list.contains(active)||folderControl.contains(active)||active===sidebarToggle||active===back||active===byId("cw-nav-divider")||active===byId("cw-list-divider"))subject.focus();
    return;
  }
  if(showNav()&&folderControl.contains(active))nav.querySelector('[aria-pressed="true"]').focus();
  else if(!showNav()&&(nav.contains(active)||active===byId("cw-nav-divider")||active===sidebarToggle&&sidebarToggle.hidden))picker.focus();
  else if(!showSplit()&&(byId("cw-list-controls").contains(active)||active===byId("cw-list-divider"))){
    view="list";list.hidden=false;detail.hidden=true;renderInspector();refreshCommandContext();selectedRow()?.focus();
  }
  else if(showSplit()&&active===back)subject.focus();
}
sidebarToggle.addEventListener("click",()=>{
  if(!canShowSidebar()||focusReading)return;
  sidebarCollapsed=!sidebarCollapsed;
  renderLayout();
});
function toggleFocus(){
  cancelDrag();
  if(!focusReading){preFocusView=view;focusReading=true;renderLayout(false);subject.focus();}
  else {
    focusReading=false;view=preFocusView;renderLayout(false);
    // Keep exit focus on the always-available mode control.
    focusToggle.focus();
  }
}
focusToggle.addEventListener("click",toggleFocus);
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||event.defaultPrevented||byId("cw-command-dialog").open)return;
  if(focusReading){event.preventDefault();toggleFocus();}
  else if(!inspector.hidden&&(inspector.contains(document.activeElement)||document.activeElement===inspectorToggle)){
    event.preventDefault();setInspector(false);
  }
});
function chooseFolder(id){
  if(!Object.hasOwn(folders,id))return;
  folder=id;view="list";renderFolder();renderLayout(false);
}
picker.addEventListener("change",()=>chooseFolder(picker.value));
nav.addEventListener("click",event=>{
  const button=event.target.closest("button[data-folder]");
  if(button)chooseFolder(button.dataset.folder);
});
messages.addEventListener("click",event=>{
  const button=event.target.closest("button[data-message]");
  if(!button||!folders[folder].some(m=>m.id===button.dataset.message))return;
  selection[folder]=button.dataset.message;view="detail";renderMessage();renderLayout(false);
  if(!showSplit())subject.focus();
});
back.addEventListener("click",()=>{
  if(showSplit()||focusReading)return;
  view="list";renderLayout(false);selectedRow()?.focus();
});
medium.addEventListener("change",()=>renderLayout());
wide.addEventListener("change",()=>renderLayout());
let drag=null;
function applyWidths(){
  const {values,max:maximum}=geometry();
  for(const kind of ["nav","list"]){
    const input=byId("cw-"+kind+"-size"), separator=byId("cw-"+kind+"-divider");
    const max=maximum[kind], value=values[kind], label=value+" pixels";
    workspace.style.setProperty("--cw-"+kind,value+"px");
    input.max=String(max);input.value=String(value);input.setAttribute("aria-valuetext",label);
    separator.setAttribute("aria-valuemax",String(max));separator.setAttribute("aria-valuenow",String(value));separator.setAttribute("aria-valuetext",label);
    byId("cw-"+kind+"-value").textContent=label;
  }
  refreshProfile();
}
function cancelDrag(){
  if(!drag)return;
  const previous=drag;drag=null;
  preferred[previous.kind]=previous.original;
  previous.handle.removeAttribute("data-dragging");
  if(previous.handle.hasPointerCapture(previous.pointer))previous.handle.releasePointerCapture(previous.pointer);
  applyWidths();
}
function finishDrag(event){
  if(!drag||event.pointerId!==drag.pointer)return;
  const previous=drag;drag=null;previous.handle.removeAttribute("data-dragging");
  if(previous.handle.hasPointerCapture(previous.pointer))previous.handle.releasePointerCapture(previous.pointer);
}
function width(kind,value){
  if(!Object.hasOwn(limits,kind)||!Number.isFinite(Number(value)))return;
  const input=byId("cw-"+kind+"-size");
  preferred[kind]=clamp(Number(value),limits[kind][0],Number(input.max));
  applyWidths();
}
for(const kind of ["nav","list"]){
  const control=byId("cw-"+kind+"-size");
  control.addEventListener("input",()=>{cancelDrag();width(kind,control.value);});
  const handle=byId("cw-"+kind+"-divider");
  handle.addEventListener("pointerdown",event=>{
    if(handle.hidden||!event.isPrimary||event.button!==0||drag)return;
    event.preventDefault();handle.focus();handle.setPointerCapture(event.pointerId);
    drag={kind,handle,pointer:event.pointerId,x:event.clientX,start:Number(control.value),original:preferred[kind],direction:getComputedStyle(workspace).direction==="rtl"?-1:1};
    handle.setAttribute("data-dragging","");
  });
  handle.addEventListener("pointermove",event=>{
    if(drag?.handle===handle&&event.pointerId===drag.pointer)width(kind,drag.start+(event.clientX-drag.x)*drag.direction);
  });
  handle.addEventListener("pointerup",finishDrag);
  handle.addEventListener("pointercancel",event=>{if(drag?.pointer===event.pointerId)cancelDrag();});
  handle.addEventListener("lostpointercapture",event=>{if(drag?.pointer===event.pointerId)cancelDrag();});
  handle.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&drag){event.preventDefault();cancelDrag();return;}
    const direction=getComputedStyle(workspace).direction==="rtl"?-1:1;
    const step=event.shiftKey?32:8;
    const value={ArrowLeft:Number(control.value)-step*direction,ArrowRight:Number(control.value)+step*direction,Home:limits[kind][0],End:Number(control.max)}[event.key];
    if(value===undefined||!Number.isFinite(value))return;
    event.preventDefault();cancelDrag();width(kind,value);
  });
}
byId("cw-reset-width").addEventListener("click",()=>{cancelDrag();preferred.nav=limits.nav[1];preferred.list=limits.list[1];applyWidths();});
// Ignore block-size-only changes and keep DOM writes outside the observer delivery.
let observedInlineSize=-1, resizeFrame=0;
new ResizeObserver(()=>{
  const size=workspace.clientWidth;
  if(size===observedInlineSize)return;
  observedInlineSize=size;
  if(resizeFrame)return;
  resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0;
    if(workspace.dataset.layout!==geometry().mode||sidebarToggle.hidden!==(!canShowSidebar()||focusReading))renderLayout();
    else applyWidths();
  });
}).observe(workspace);
byId("cw-theme").addEventListener("change",event=>{
  if(["light","dark","auto"].includes(event.target.value))document.documentElement.dataset.gcTheme=event.target.value;
});
// Local action registry delegates to existing workspace handlers.
const commandDialog=byId("cw-command-dialog"), commandTrigger=byId("cw-command-trigger");
const commandList=byId("cw-command-list");
const setDensity=value=>{density.value=value;density.dispatchEvent(new Event("change",{bubbles:true}));};
const setTheme=value=>{const theme=byId("cw-theme");theme.value=value;theme.dispatchEvent(new Event("change",{bubbles:true}));};
const canRead=()=>!focusReading&&!detail.hidden;
const commands=[
  {id:"focus",label:()=>focusReading?"Exit focus reading":"Enter focus reading",keywords:"distraction free reader",group:"View",enabled:()=>true,run:toggleFocus,after:()=>focusReading?subject:focusToggle},
  {id:"sidebar",label:()=>sidebarCollapsed?"Show sidebar":"Hide sidebar",keywords:"navigation collapse expand",group:"View",enabled:()=>canShowSidebar()&&!focusReading,run:()=>sidebarToggle.click(),after:()=>sidebarToggle},
  {id:"details",label:()=>inspectorOpen?"Hide message details":"Show message details",keywords:"inspector metadata",group:"View",enabled:canRead,run:()=>setInspector(!inspectorOpen),after:()=>inspectorOpen?byId("cw-inspector-title"):inspectorToggle},
  {id:"previous",label:()=>"Previous message",keywords:"older back",group:"Message",enabled:()=>canRead()&&folders[folder].indexOf(activeMessage())>0,run:()=>stepMessage(-1),after:()=>subject},
  {id:"next",label:()=>"Next message",keywords:"newer forward",group:"Message",enabled:()=>canRead()&&folders[folder].indexOf(activeMessage())<folders[folder].length-1,run:()=>stepMessage(1),after:()=>subject},
  ...Object.keys(folders).map(id=>({id:"folder-"+id,label:()=>"Open "+(id==="inbox"?"Inbox":"Archive"),keywords:"mailbox folder",group:"Navigate",enabled:()=>!focusReading,run:()=>chooseFolder(id),after:()=>byId("cw-list-title")})),
  ...["compact","standard","comfortable"].map(value=>({id:"density-"+value,label:()=>value[0].toUpperCase()+value.slice(1)+" list density",keywords:"spacing rows",group:"View",enabled:()=>!focusReading&&!list.hidden,run:()=>setDensity(value),after:()=>density})),
  ...["light","dark","auto"].map(value=>({id:"theme-"+value,label:()=>value==="auto"?"Follow system appearance":"Switch to "+value+" appearance",keywords:"theme color",group:"Appearance",enabled:()=>true,run:()=>setTheme(value),after:()=>byId("cw-theme")}))
];
const profiles=Object.freeze({
  balanced:Object.freeze({nav:240,list:320,density:"standard",collapsed:false,inspector:false}),
  triage:Object.freeze({nav:192,list:384,density:"compact",collapsed:false,inspector:true}),
  reading:Object.freeze({nav:240,list:256,density:"comfortable",collapsed:true,inspector:false})
});
const profileChoice=byId("cw-profile-choice"),profileStatus=byId("cw-profile-status");
let personalProfile=null;
const snapshotProfile=()=>({nav:preferred.nav,list:preferred.list,density:density.value,collapsed:sidebarCollapsed,inspector:inspectorOpen});
const sameProfile=(a,b)=>!!b&&Object.keys(a).every(key=>a[key]===b[key]);
function refreshProfile(){
  const snapshot=snapshotProfile();
  const match=Object.keys(profiles).find(key=>sameProfile(snapshot,profiles[key]));
  const name=match?match[0].toUpperCase()+match.slice(1):sameProfile(snapshot,personalProfile)?"Personal":"Custom";
  byId("cw-profile-current").textContent=name;
}
function applyProfile(id){
  if(focusReading)return;
  const profile=Object.hasOwn(profiles,id)?profiles[id]:id==="personal"?personalProfile:null;
  if(!profile)return;
  cancelDrag();
  const active=document.activeElement;
  preferred.nav=profile.nav;preferred.list=profile.list;
  sidebarCollapsed=profile.collapsed;inspectorOpen=profile.inspector;
  setDensity(profile.density);
  // A profile changes presentation, not the active compact destination.
  renderLayout(false);
  if(active.closest?.("[hidden]"))focusVisible(detail.hidden?commandTrigger:subject);
  profileChoice.value=id;
  profileStatus.textContent="Applied "+(id==="personal"?"personal":id)+" layout.";
}
byId("cw-profile-apply").addEventListener("click",()=>applyProfile(profileChoice.value));
byId("cw-profile-reset").addEventListener("click",()=>applyProfile("balanced"));
byId("cw-profile-save").addEventListener("click",()=>{
  if(focusReading)return;
  cancelDrag();personalProfile=Object.freeze(snapshotProfile());
  const option=profileChoice.querySelector('option[value="personal"]');
  option.disabled=false;option.textContent="Personal";
  profileChoice.value="personal";refreshProfile();
  profileStatus.textContent="Personal layout saved for this tab.";
  refreshCommandContext();
});
commands.push(...["balanced","triage","reading","personal"].map(id=>({
  id:"profile-"+id,label:()=>"Apply "+id+" layout",keywords:"workspace preset profile",group:"Layout",
  enabled:()=>!focusReading&&(id!=="personal"||personalProfile!==null),
  run:()=>applyProfile(id),after:()=>commandTrigger
})));
const commandMap=new Map(commands.map(command=>[command.id,command]));
const commandButtons=new Map();
for(const command of commands){
  const row=document.createElement("li"),button=document.createElement("button"),label=document.createElement("span"),meta=document.createElement("span");
  button.type="button";button.className="gc-command__item";button.dataset.gcCommand=command.id;button.dataset.gcKeywords=command.keywords;
  label.textContent=command.label();meta.className="gc-command__meta";meta.textContent=command.group;
  button.append(label,meta);row.append(button);commandList.append(row);commandButtons.set(command.id,{button,label});
}
let commandFocusTarget=null, palette=null, commandInvoker=null;
function refreshCommandContext(){
  for(const command of commands){
    const {button,label}=commandButtons.get(command.id);
    const title=command.label();
    if(label.textContent!==title)label.textContent=title;
    const disabled=String(!command.enabled());
    if(button.getAttribute("aria-disabled")!==disabled)button.setAttribute("aria-disabled",disabled);
  }
  palette?.refresh();
}
function focusVisible(target){
  if(target?.isConnected&&target.getClientRects().length&&!target.closest("[hidden]"))target.focus();
  else commandTrigger.focus();
}
palette=initCommandPalette(commandDialog,{shortcut:false,onSelect(button,{signal}){
  const command=commandMap.get(button.dataset.gcCommand);
  if(signal.aborted||!command?.enabled())throw Error("Unavailable command");
  command.run();commandFocusTarget=command.after();
}});
function openCommands(){
  if(commandDialog.open)return;
  commandInvoker=document.activeElement;commandFocusTarget=null;
  refreshCommandContext();
  palette.open();
}
commandTrigger.addEventListener("click",openCommands);
byId("cw-command-close").addEventListener("click",()=>palette.close());
document.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.altKey||event.shiftKey||event.repeat)return;
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){
    event.preventDefault();openCommands();
  }
});
commandDialog.addEventListener("close",()=>{
  if(commandDialog.open)return;
  const target=commandFocusTarget||commandInvoker;
  commandFocusTarget=null;commandInvoker=null;
  focusVisible(target);
});
renderFolder();renderLayout(false);
