import { markWorkspaceChanged } from "./workspace-shell.js";
import { defineCustomElements } from "../src/index.js";
defineCustomElements();
const $=id=>document.getElementById(id);
const photos=[
 {id:"saturn",title:"Saturn and Mimas",date:"2009",credit:"NASA/JPL/Space Science Institute",alt:"Saturn's rings and small moon Mimas"},
 {id:"earth",title:"The Blue Marble",date:"1972",credit:"Apollo 17 crew / NASA",alt:"Earth showing Africa and Antarctica against black space"},
 {id:"earthrise",title:"Earthrise",date:"1968",credit:"Bill Anders / NASA",alt:"Earth rising over the lunar horizon"}
];
const favorites=new Set(),viewer=$("photo-viewer"),grid=$("photo-grid");
let current=0,returnId=null,sequence=photos;
$("appearance").addEventListener("change",e=>document.documentElement.dataset.gcTheme=e.target.value);
function visible(){return photos.filter(p=>$("photo-filter").value==="all"||favorites.has(p.id));}
function render(){
 const entries=visible();
 grid.dataset.count=String(entries.length);
 grid.replaceChildren(...entries.map(p=>{
  const b=document.createElement("button"),img=document.createElement("img"),caption=document.createElement("span"),title=document.createElement("strong"),date=document.createElement("small");
  b.type="button";b.dataset.photo=p.id;b.className="photo-tile";img.src="./media/"+p.id+".jpg";img.alt=p.alt;
  img.addEventListener("error",()=>{img.hidden=true;const unavailable=document.createElement("span");unavailable.className="photo-unavailable";unavailable.textContent="Image unavailable";b.prepend(unavailable);},{once:true});
  title.textContent=p.title;date.textContent=p.date+(favorites.has(p.id)?" · Favorite":"");caption.append(title,date);b.append(img,caption);return b;
 }));
 $("photo-count").textContent=entries.length+" photo"+(entries.length===1?"":"s");$("photo-empty").hidden=!!entries.length;
}
function show(index){current=(index+sequence.length)%sequence.length;const p=sequence[current];$("photo-full").hidden=false;$("photo-error").hidden=true;$("photo-full").src="./media/"+p.id+".jpg";$("photo-full").alt=p.alt;$("photo-title").textContent=p.title;$("photo-position").textContent=(current+1)+" of "+sequence.length;$("photo-credit").textContent=p.date+" · "+p.credit;$("photo-prev").disabled=$("photo-next").disabled=sequence.length<2;const fav=favorites.has(p.id);$("photo-favorite").setAttribute("aria-pressed",String(fav));$("photo-favorite").textContent=fav?"Remove favorite":"Favorite";}
grid.addEventListener("click",e=>{const b=e.target.closest("button[data-photo]");if(!b)return;returnId=b.dataset.photo;sequence=visible();show(sequence.findIndex(p=>p.id===returnId));viewer.showModal();});
$("photo-prev").addEventListener("click",()=>show(current-1));$("photo-next").addEventListener("click",()=>show(current+1));
$("photo-favorite").addEventListener("click",()=>{markWorkspaceChanged();const id=sequence[current].id;favorites.has(id)?favorites.delete(id):favorites.add(id);show(current);});
$("photo-close").addEventListener("click",()=>viewer.close());
viewer.addEventListener("close",()=>{render();(grid.querySelector('[data-photo="'+returnId+'"]')||$("photo-filter")).focus();});
viewer.addEventListener("keydown",e=>{if(sequence.length>1&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();const rtl=getComputedStyle(viewer).direction==="rtl";show(current+((e.key==="ArrowLeft")!==rtl?-1:1));}});
$("photo-full").addEventListener("error",()=>{$("photo-full").hidden=true;$("photo-error").hidden=false;});
$("photo-filter").addEventListener("change",render);render();
