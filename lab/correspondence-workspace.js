// Fictional correspondence; no accounts, persistence, network or external actions.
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
let folder="inbox", view="list";
const activeMessage=()=>folders[folder].find(m=>m.id===selection[folder]);
const selectedRow=()=>messages.querySelector('[aria-pressed="true"]');
function renderMessage(){
  const m=activeMessage();
  subject.textContent=m.subject;
  byId("cw-sender").textContent=m.sender;
  byId("cw-date").textContent=m.date;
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
  if(preserveFocus&&!medium.matches){
    if(list.contains(active))view="list";
    else if(detail.contains(active))view="detail";
  }
  // Unhide the target before moving focus; width controls are separate from content.
  nav.hidden=!wide.matches;
  folderControl.hidden=wide.matches;
  list.hidden=!medium.matches&&view==="detail";
  detail.hidden=!medium.matches&&view==="list";
  back.hidden=medium.matches;
  byId("cw-nav-controls").hidden=!wide.matches;
  byId("cw-list-controls").hidden=!medium.matches;
  if(!preserveFocus)return;
  if(wide.matches&&folderControl.contains(active))nav.querySelector('[aria-pressed="true"]').focus();
  else if(!wide.matches&&nav.contains(active))picker.focus();
  else if(!medium.matches&&byId("cw-list-controls").contains(active))selectedRow()?.focus();
  else if(medium.matches&&active===back)subject.focus();
}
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
  if(!medium.matches)subject.focus();
});
back.addEventListener("click",()=>{
  if(medium.matches)return;
  view="list";renderLayout(false);selectedRow()?.focus();
});
medium.addEventListener("change",()=>renderLayout());
wide.addEventListener("change",()=>renderLayout());
const sizes=Object.freeze({"1":"Compact","2":"Standard","3":"Wide"});
function width(kind,value){
  if(!Object.hasOwn(sizes,value))return;
  workspace.dataset[kind+"Size"]=value;
  const input=byId("cw-"+kind+"-size");input.value=value;input.setAttribute("aria-valuetext",sizes[value]);
  byId("cw-"+kind+"-value").textContent=sizes[value];
}
for(const kind of ["nav","list"]){
  const control=byId("cw-"+kind+"-size");
  control.addEventListener("input",()=>width(kind,control.value));
}
byId("cw-reset-width").addEventListener("click",()=>{width("nav","2");width("list","2");});
byId("cw-theme").addEventListener("change",event=>{
  if(["light","dark","auto"].includes(event.target.value))document.documentElement.dataset.gcTheme=event.target.value;
});
renderFolder();renderLayout(false);
