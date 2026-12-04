import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id);
const notes=[
  {id:1,title:"A slower Saturday",category:"Personal",body:"Leave the morning unplanned.\n\nWalk to the market, pick up something fresh, then spend an hour reading by the window.\n\nThings to bring\nA reusable bag, water, and the small notebook.\n\nIf it rains, make coffee and sort the photographs from last month.",pinned:true},
  {id:2,title:"Ideas for the reading corner",category:"Home",body:"A lamp with warm light.\nA small shelf for the books currently in rotation.\nKeep the window clear.",pinned:false},
  {id:3,title:"Garden observations",category:"Personal",body:"The rosemary is doing well near the sunny wall. Move the mint into its own pot before spring.",pinned:false},
  {id:4,title:"Books to revisit",category:"Reading",body:"A short novel for quiet evenings.\nEssays on nature.\nA history of maps.",pinned:false}
];
let nextId=5,selected=1;
const list=$("note-list"),search=$("note-search"),title=$("note-title"),body=$("note-body"),pin=$("pin-note");
const compact=matchMedia("(max-width:760px)");
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
const current=()=>notes.find(n=>n.id===selected);
const displayTitle=n=>n.title.trim()||"Untitled note";
function renderList(){
  const q=search.value.trim().toLocaleLowerCase();
  const visible=notes.filter(n=>(n.title+" "+n.body+" "+n.category).toLocaleLowerCase().includes(q)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.id-a.id);
  const focusId=document.activeElement?.dataset.noteId;
  list.replaceChildren(...visible.map(n=>{
    const li=document.createElement("li"),button=document.createElement("button"),name=document.createElement("strong"),snippet=document.createElement("small"),meta=document.createElement("small");
    button.type="button";button.dataset.noteId=n.id;button.setAttribute("aria-pressed",String(n.id===selected));
    name.textContent=displayTitle(n);const excerpt=n.body.trim().replace(/\s+/g," ");
    snippet.textContent=excerpt.length>88?excerpt.slice(0,88).replace(/\s+\S*$/,"")+"…":excerpt||"Empty note";
    meta.className="notes-list-meta";
    meta.textContent=(n.pinned?"Pinned · ":"")+n.category;
    button.append(name,snippet,meta);li.append(button);return li;
  }));
  if(focusId) [...list.querySelectorAll("button")].find(b=>b.dataset.noteId===focusId)?.focus({preventScroll:true});
  $("note-count").textContent=visible.length+" note"+(visible.length===1?"":"s");
  $("notes-empty").hidden=visible.length!==0;
}
function updateMeta(){
  const n=current();if(!n)return;
  $("word-count").textContent=(n.body.trim()?n.body.trim().split(/\s+/).length:0)+" words";
  $("editor-status").textContent="Session only";
  pin.setAttribute("aria-pressed",String(n.pinned));pin.querySelector("span").textContent=n.pinned?"Unpin":"Pin";
}
function select(id,{focus=false}={}){
  selected=id;const n=current();
  $("note-page").hidden=!n;$("editor-empty").hidden=!!n;pin.disabled=!n;
  if(n){title.value=n.title;body.value=n.body;$("note-category").textContent=n.category;updateMeta();}
  renderList();
  if(focus&&compact.matches){document.body.dataset.noteView="editor";title.focus(); }
}
list.addEventListener("click",e=>{const b=e.target.closest("button[data-note-id]");if(b)select(Number(b.dataset.noteId),{focus:true});});
search.addEventListener("input",renderList);
for(const field of [title,body])field.addEventListener("input",()=>{const n=current();if(!n)return;n.title=title.value;n.body=body.value;renderList();updateMeta();});
pin.addEventListener("click",()=>{const n=current();if(!n)return;n.pinned=!n.pinned;renderList();updateMeta();});
$("new-note").addEventListener("click",()=>{const n={id:nextId++,title:"",body:"",category:"Personal",pinned:false};notes.push(n);search.value="";select(n.id,{focus:true});title.focus();});
$("return-notes").addEventListener("click",()=>{document.body.dataset.noteView="library";const b=list.querySelector('[aria-pressed="true"]');(b||$("library-heading")).focus();});
compact.addEventListener("change",()=>{
  if(!compact.matches)return;
  const active=document.activeElement;
  document.body.dataset.noteView=active?.closest(".notes-editor")?"editor":"library";
});
select(selected);
