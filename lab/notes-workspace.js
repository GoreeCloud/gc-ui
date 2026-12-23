// Sample notes only: no storage, account or network.
import {defineCustomElements} from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById("nw-"+id);
const notes=[
 {id:1,title:"A slower Saturday",category:"Personal",pinned:true,body:"Leave the morning unplanned.\n\nWalk to the market, pick up something fresh, then spend an hour reading by the window.\n\nBring a reusable bag, water and the small notebook."},
 {id:2,title:"Ideas for the reading corner",category:"Home",pinned:false,body:"A lamp with warm light.\nA small shelf for the books we are reading now.\nKeep the window clear."},
 {id:3,title:"Garden observations",category:"Personal",pinned:false,body:"The rosemary is doing well near the sunny wall. Move the mint into its own pot before spring."},
 {id:4,title:"Books to revisit",category:"Reading",pinned:false,body:"A short novel for quiet evenings.\nEssays on nature.\nA history of maps."}
];
const list=$("list"),search=$("search"),title=$("note-title"),body=$("body"),compact=matchMedia("(max-width:760px)");
let nextId=5,selected=1,filter="all";
const current=()=>notes.find(n=>n.id===selected);
const nameOf=n=>n.title.trim()||"Untitled note";
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.dir="auto";e.textContent=text;return e;};
function renderList(){
 const query=search.value.trim().toLocaleLowerCase(),focused=document.activeElement?.dataset?.note;
 const visible=notes.filter(n=>(filter==="all"||n.pinned)&&[nameOf(n),n.body,n.category].join(" ").toLocaleLowerCase().includes(query))
  .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.id-a.id);
 list.replaceChildren(...visible.map(n=>{
  const li=document.createElement("li"),b=document.createElement("button");
  b.type="button";b.dataset.note=n.id;b.setAttribute("aria-pressed",String(n.id===selected));
  b.append(el("strong","",nameOf(n)),el("span","nw-excerpt",n.body.trim().replace(/\s+/g," ").slice(0,160)||"Empty note"),el("span","nw-meta",(n.pinned?"Pinned · ":"")+n.category));
  li.append(b);return li;
 }));
 if(focused)list.querySelector('[data-note="'+focused+'"]')?.focus({preventScroll:true});
 $("count").textContent=visible.length+(visible.length===1?" note":" notes");
 $("empty").hidden=visible.length>0;
 $("empty").textContent=filter==="pinned"&&!query?"No pinned notes yet.":"No matching notes. Try another search.";
}
function fitTitle(){if(title.clientWidth){title.style.height="auto";title.style.height=title.scrollHeight+"px";}}
function renderMeta(){
 const n=current(),words=n.body.trim()?n.body.trim().split(/\s+/).length:0;
 $("category").textContent=n.category;$("words").textContent=words+(words===1?" word":" words");$("pin").textContent=n.pinned?"Unpin":"Pin";
}
function open(id,{focus=false}={}){
 selected=id;const n=current();title.value=n.title;body.value=n.body;renderMeta();renderList();
 if(focus&&compact.matches){document.body.dataset.noteView="editor";title.focus();}
 fitTitle();
}
function setFilter(value){
 filter=value;for(const b of document.querySelectorAll("[data-filter]"))b.setAttribute("aria-pressed",String(b.dataset.filter===value));renderList();
}
list.addEventListener("click",e=>{const b=e.target.closest("[data-note]");if(b)open(Number(b.dataset.note),{focus:true});});
search.addEventListener("input",renderList);
for(const b of document.querySelectorAll("[data-filter]"))b.addEventListener("click",()=>setFilter(b.dataset.filter));
title.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();body.focus();}});
title.addEventListener("input",()=>{if(/[\r\n]/.test(title.value))title.value=title.value.replace(/[\r\n]+/g," ");fitTitle();});
for(const field of [title,body])field.addEventListener("input",()=>{const n=current();n.title=title.value;n.body=body.value;renderList();renderMeta();});
$("pin").addEventListener("click",()=>{const n=current();n.pinned=!n.pinned;renderList();renderMeta();});
$("new").addEventListener("click",()=>{
 const n={id:nextId++,title:"",category:"Personal",pinned:false,body:""};notes.push(n);search.value="";setFilter("all");open(n.id,{focus:true});title.focus();
});
$("back").addEventListener("click",()=>{document.body.dataset.noteView="library";(list.querySelector('[aria-pressed="true"]')||$("title")).focus();});
compact.addEventListener("change",()=>{if(compact.matches)document.body.dataset.noteView=document.activeElement?.closest(".nw-editor")?"editor":"library";fitTitle();});
addEventListener("resize",fitTitle);
$("theme").addEventListener("change",e=>{document.documentElement.dataset.gcTheme=e.target.value;});
open(selected);
