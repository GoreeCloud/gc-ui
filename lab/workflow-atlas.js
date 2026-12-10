import {inspectComposition} from "./content-layout-audit.js";
// Synthetic, tab-local workflows. No storage, fetch, telemetry or external actions.
const byId = id => document.getElementById(id);
const choice = byId("workflow");
const sections = [...document.querySelectorAll("[data-workflow]")];
function showWorkflow(id, moveFocus = false) {
  const target = sections.find(section => section.id === id);
  if (!target) return;
  for (const section of sections) section.hidden = section !== target;
  choice.value = id;
  if (moveFocus) {
    const heading = target.querySelector("h2");
    heading.tabIndex = -1;
    heading.focus();
  }
}
choice.addEventListener("change", () => showWorkflow(choice.value));
const theme = byId("atlas-theme");
theme.addEventListener("change", () => {
  if (["light", "dark", "auto"].includes(theme.value)) document.documentElement.dataset.gcTheme = theme.value;
});
const note = byId("note");
function countWords() {
  const count = note.value.trim().split(/\s+/u).filter(Boolean).length;
  byId("word-count").textContent = count + (count === 1 ? " word" : " words");
}
note.addEventListener("input", countWords);
countWords();
const taskList = byId("task-list");
const taskFilter = byId("task-filter");
const tasks = [...taskList.querySelectorAll("li")];
function updateTasks() {
  let completed = 0;
  let visible = 0;
  for (const row of tasks) {
    const done = row.querySelector("input").checked;
    if (done) completed++;
    row.hidden = taskFilter.value === "open" ? done : taskFilter.value === "done" ? !done : false;
    if (!row.hidden) visible++;
  }
  byId("task-count").textContent = completed + " of " + tasks.length + " complete";
  byId("tasks-empty").hidden = visible !== 0;
}
taskList.addEventListener("change", event => {
  const row = event.target.closest("li");
  updateTasks();
  // Filtering may hide the focused checkbox. Return focus to the view selector.
  if (row?.hidden) taskFilter.focus();
});
taskFilter.addEventListener("change", updateTasks);
updateTasks();
const sort = byId("sort-records");
const records = byId("records");
sort.addEventListener("change", () => {
  const rows = [...records.rows];
  const bySize = sort.value === "size";
  rows.sort((a,b) => bySize ? Number(b.dataset.size) - Number(a.dataset.size) : a.cells[0].textContent.localeCompare(b.cells[0].textContent, "en"));
  for (const row of rows) records.append(row);
  byId("name-column").removeAttribute("aria-sort");
  byId("size-column").removeAttribute("aria-sort");
  byId(bySize ? "size-column" : "name-column").setAttribute("aria-sort", bySize ? "descending" : "ascending");
});
const eventFilter = byId("event-filter");
const events = [...byId("events").children];
function updateEvents() {
  let count = 0;
  for (const event of events) {
    event.hidden = eventFilter.value !== "all" && event.dataset.kind !== eventFilter.value;
    if (!event.hidden) count++;
  }
  byId("event-count").textContent = count + (count === 1 ? " event" : " events");
}
eventFilter.addEventListener("change", updateEvents);
updateEvents();
const actionFilter = byId("action-filter");
const actions = byId("actions");
const actionRows = [...actions.children];
function updateActions() {
  const query = actionFilter.value.trim().toLocaleLowerCase("en");
  let matches = 0;
  for (const row of actionRows) {
    row.hidden = !row.textContent.toLocaleLowerCase("en").includes(query);
    if (!row.hidden) matches++;
  }
  byId("actions-empty").hidden = matches !== 0;
}
actionFilter.addEventListener("input", updateActions);
actions.addEventListener("click", event => {
  const action = event.target.closest("button[data-action]");
  if (action && !action.closest("li").hidden) showWorkflow(action.dataset.action, true);
});
updateActions();
showWorkflow(choice.value);

// All examples remain in the current tab; no network or persistence.
const previews = Object.freeze({
  garden: ["Garden journal","Planting plans and notes for the next season."],
  recipes: ["Recipe index","Three sample recipes grouped by season."],
  travel: ["Travel notes","Ideas for a quiet weekend walk."]
});
const library = byId("library-files");
const collectionPane=byId("library-collection"), detailPane=byId("library-detail");
const libraryBack=byId("library-back"), libraryTitle=byId("library-title");
const compactLibrary=matchMedia("(max-width:48rem)");
let libraryView="collection";
const selectedFile=()=>library.querySelector('[aria-pressed="true"]');
function renderLibrary() {
  const compact=compactLibrary.matches, active=document.activeElement;
  // On narrowing, preserve the pane that contains focus. On widening, the
  // compact Back action disappears; focus moves to the still-visible title.
  if(compact && collectionPane.contains(active)) libraryView="collection";
  else if(compact && detailPane.contains(active)) libraryView="detail";
  collectionPane.hidden=compact && libraryView==="detail";
  detailPane.hidden=compact && libraryView==="collection";
  libraryBack.hidden=!compact;
  if(!compact && active===libraryBack) libraryTitle.focus();
}
compactLibrary.addEventListener("change",renderLibrary);
renderLibrary();
libraryBack.addEventListener("click",()=>{
  if(!compactLibrary.matches)return;
  libraryView="collection";
  collectionPane.hidden=false;
  detailPane.hidden=true;
  selectedFile()?.focus();
});
library.addEventListener("click", event => {
  const button=event.target.closest("button[data-file]");
  if (!button || !Object.hasOwn(previews,button.dataset.file)) return;
  for(const item of library.querySelectorAll("button")) item.setAttribute("aria-pressed", String(item===button));
  const [title,body]=previews[button.dataset.file];
  byId("library-title").textContent=title;
  byId("library-text").textContent=body;
  libraryView="detail";
  if(compactLibrary.matches){
    detailPane.hidden=false;
    collectionPane.hidden=true;
    libraryTitle.focus();
  }
});
const message=byId("local-message");
byId("local-message-form").addEventListener("submit", event => {
  event.preventDefault();
  const value=message.value.trim();
  if(!value) { byId("message-status").textContent="Enter a reply first."; message.focus(); return; }
  const thread=byId("thread");
  if(thread.children.length>=52) { byId("message-status").textContent="Sample thread limit reached. Reload to reset."; return; }
  const row=document.createElement("li");
  const header=document.createElement("div");
  header.className="atlas-message-head";
  const name=document.createElement("strong");
  name.textContent="You · local";
  const body=document.createElement("p");
  body.textContent=value.slice(0,500);
  header.append(name); row.append(header,body); thread.append(row);
  message.value="";
  byId("message-status").textContent="Sample reply added locally; nothing sent.";
  message.focus();
});
const weekStart=new Date(Date.UTC(2026,0,12));
let weekOffset=0, selectedDay=0;
const agenda=Object.freeze({"2026-01-12":["09:00 · Check seedlings","15:30 · Review garden journal"],"2026-01-14":["11:00 · Library visit"],"2026-01-17":["10:00 · Plant basil"],"2026-01-19":["09:00 · Review planting plan"]});
const dateFormat=(options)=>new Intl.DateTimeFormat("en-US",{...options,timeZone:"UTC"});
const dayAt=(index)=>new Date(weekStart.getTime()+(weekOffset*7+index)*86400000);
function renderWeek(focusDay=false) {
  const days=byId("week-days");
  days.replaceChildren();
  const start=dayAt(0),end=dayAt(6);
  byId("week-label").textContent=dateFormat({month:"short",day:"numeric"}).format(start)+" – "+dateFormat({month:"short",day:"numeric",year:"numeric"}).format(end);
  byId("week-prev").disabled=weekOffset<=-4;
  byId("week-next").disabled=weekOffset>=4;
  for(let i=0;i<7;i++){
    const date=dayAt(i),button=document.createElement("button");
    button.type="button"; button.className="gc-button gc-button--quiet atlas-day";
    button.textContent=dateFormat({weekday:"short",day:"numeric"}).format(date);
    button.setAttribute("aria-label",dateFormat({weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(date));
    button.setAttribute("aria-pressed",String(i===selectedDay));
    button.addEventListener("click",()=>{selectedDay=i;renderWeek(true);});
    days.append(button);
  }
  const selected=dayAt(selectedDay);
  byId("agenda-title").textContent=dateFormat({weekday:"long",month:"long",day:"numeric"}).format(selected);
  const items=byId("agenda-items");items.replaceChildren();
  const entries=agenda[selected.toISOString().slice(0,10)]||[];
  for(const entry of entries){const li=document.createElement("li");li.textContent=entry;items.append(li);}
  byId("agenda-empty").hidden=entries.length!==0;
  if(focusDay)days.children[selectedDay].focus();
}
byId("week-prev").addEventListener("click",()=>{if(weekOffset>-4){weekOffset--;renderWeek();if(byId("week-prev").disabled)byId("week-next").focus();}});
byId("week-next").addEventListener("click",()=>{if(weekOffset<4){weekOffset++;renderWeek();if(byId("week-next").disabled)byId("week-prev").focus();}});
renderWeek();
const incidentFilter=byId("incident-filter");
function filterIncidents(){
  let count=0;
  for(const row of byId("service-rows").children){
    row.hidden=incidentFilter.value!=="all"&&row.dataset.state!==incidentFilter.value;
    if(!row.hidden)count++;
  }
  byId("incident-count").textContent=count+" of 3 sample services";
}
incidentFilter.addEventListener("change",filterIncidents);
filterIncidents();
byId("reading-size").addEventListener("change",event=>{
  byId("reading-content").classList.toggle("atlas-reading-large",event.target.value==="large");
});

const initialPositions={source:[60,90],transform:[160,50],output:[260,110]};
let positions=structuredClone(initialPositions);
const graphNode=byId("graph-node");
const graphNames={source:"Input",transform:"Process",output:"Output"};
function renderGraph(){
  for(const [key,[x,y]] of Object.entries(positions)){
    const node=byId("graph-"+key);
    node.setAttribute("transform","translate("+x+" "+y+")");
    node.classList.toggle("atlas-selected",key===graphNode.value);
  }
  byId("graph-edges").setAttribute("d","M"+positions.source.join(" ")+"L"+positions.transform.join(" ")+"L"+positions.output.join(" "));
  const [x,y]=positions[graphNode.value];
  byId("graph-position").textContent=graphNames[graphNode.value]+": "+x+", "+y;
  const list=byId("graph-list");list.replaceChildren();
  for(const [key,point] of Object.entries(positions)){
    const li=document.createElement("li");li.textContent=graphNames[key]+": "+point.join(", ");list.append(li);
  }
}
graphNode.addEventListener("change",renderGraph);
const directions={left:[-10,0],right:[10,0],up:[0,-10],down:[0,10]};
byId("canvas").addEventListener("click",event=>{
  const button=event.target.closest("button[data-move]");
  if(!button||!Object.hasOwn(directions,button.dataset.move))return;
  const [dx,dy]=directions[button.dataset.move],point=positions[graphNode.value];
  point[0]=Math.max(30,Math.min(290,point[0]+dx));
  point[1]=Math.max(30,Math.min(150,point[1]+dy));
  renderGraph();
});
byId("graph-reset").addEventListener("click",()=>{positions=structuredClone(initialPositions);renderGraph();});
renderGraph();
const studies=[...byId("gallery-items").querySelectorAll("button[data-study]")];
const studyDescriptions={dawn:"Dawn — warm sky and mountain silhouette.",grove:"Grove — three trees in a green landscape.",shore:"Shore — blue water and a sandy shoreline."};
function showStudy(index,target,caption){
  const source=studies[index],art=source.querySelector("svg").cloneNode(true);
  art.removeAttribute("aria-hidden");
  art.setAttribute("role","img");art.setAttribute("aria-label",studyDescriptions[source.dataset.study]);
  byId(target).replaceChildren(art);
  byId(caption).textContent=studyDescriptions[source.dataset.study]+" ("+(index+1)+" of "+studies.length+")";
}
let galleryIndex=0,viewerIndex=0;
byId("gallery-items").addEventListener("click",event=>{
  const index=studies.indexOf(event.target.closest("button[data-study]"));
  if(index<0)return;
  galleryIndex=index;
  studies.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===index)));
  showStudy(galleryIndex,"study-art","study-caption");
});
showStudy(galleryIndex,"study-art","study-caption");
function renderViewer(){
  showStudy(viewerIndex,"immersive-art","immersive-caption");
}
byId("view-prev").addEventListener("click",()=>{viewerIndex=(viewerIndex+studies.length-1)%studies.length;renderViewer();});
byId("view-next").addEventListener("click",()=>{viewerIndex=(viewerIndex+1)%studies.length;renderViewer();});
byId("view-chrome").addEventListener("click",event=>{
  const button=event.currentTarget,active=button.getAttribute("aria-pressed")!=="true";
  button.setAttribute("aria-pressed",String(active));
  byId("immersive").classList.toggle("atlas-focus-view",active);
  button.textContent=active?"Exit focus view":"Focus view";
});
renderViewer();
const zones={herbs:["Herbs","Morning light · basil and mint."],path:["Path","Clear central route · keep unobstructed."],trees:["Trees","Afternoon shade · sample orchard."]};
function renderZone(){
  const selected=byId("garden-zone").value;
  for(const key of Object.keys(zones))byId("zone-"+key).classList.toggle("atlas-selected",key===selected);
  const [title,detail]=zones[selected];
  byId("zone-title").textContent=title;byId("zone-detail").textContent=detail;
}
byId("garden-zone").addEventListener("change",renderZone);renderZone();
function transformText(){
  const source=byId("tool-input").value.slice(0,2000),op=byId("text-transform").value;
  const result=op==="upper"?source.toUpperCase():op==="lower"?source.toLowerCase():op==="trim"?source.split("\n").map(line=>line.trim()).join("\n"):source;
  byId("tool-result").textContent=result;
  byId("tool-count").textContent=Array.from(result).length+" characters";
}
byId("tool-input").addEventListener("input",transformText);
byId("text-transform").addEventListener("change",transformText);
byId("tool-reset").addEventListener("click",()=>{byId("text-transform").value="original";transformText();});
transformText();

const profileProduct=byId("profile-product"),profileLayout=byId("profile-layout");
function renderProfile(){
  const profile=profileProduct.selectedOptions[0];
  byId("profile-task").textContent=profile.dataset.workflowLabel;
  byId("profile-compact").textContent=profile.dataset.compact;
  profileLayout.replaceChildren();
  for(const id of [profile.dataset.primary,...profile.dataset.secondary.split(",")]){
    const source=[...choice.options].find(option=>option.value===id);
    if(!source)continue;
    const option=document.createElement("option");
    option.value=id;option.textContent=source.textContent+(id===profile.dataset.primary?" · Primary":" · Secondary");
    profileLayout.append(option);
  }
}
profileProduct.addEventListener("change",renderProfile);
byId("profile-preview").addEventListener("click",()=>{
  if(matchMedia("(max-width: 48rem)").matches)byId("architecture-guidance").open=false;
  showWorkflow(profileLayout.value,true);
});
renderProfile();
byId("audit-workflow").addEventListener("click",()=>{
  const active=sections.find(section=>!section.hidden);
  if(!active)return;
  const result=inspectComposition(active);
  const f=result.findings;
  byId("audit-result").textContent=active.querySelector("h2").textContent+": "+f.explicitCards+" explicit cards, "+f.nestedCards+" nested cards, "+f.repeatedBoundedGroups+" repeated groups, "+f.boxedNavigation+" boxed navigation, "+f.declaredFunctionalSurfaces+" declared surfaces. "+(result.truncated?"Scan truncated. ":"")+"Visual acceptance is not assessed.";
});
