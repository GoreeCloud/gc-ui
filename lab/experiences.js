// Local fixtures only. No AI inference, message delivery or photo service.
import {applyTheme} from "../src/theme.js";
const $=id=>document.getElementById(id);
for(const [id,mode,customAccent] of [["chat","light","#704067"],["messages","light","#006d70"],["photos","dark","#d9a65f"]])applyTheme($(id),{mode,customAccent});
const sections=["chat","messages","photos"];
const bar=document.querySelector(".studio-bar");
const measureBar=()=>document.documentElement.style.setProperty("--studio-bar-size",bar.getBoundingClientRect().height+"px");
new ResizeObserver(measureBar).observe(bar);measureBar();
const threadToggle=$("thread-toggle"),threadList=$("thread-list");
function setThreadExpanded(expanded){threadToggle.setAttribute("aria-expanded",String(expanded));threadToggle.textContent=expanded?"Hide threads":"Show threads";threadList.classList.toggle("compact-expanded",expanded);}
threadToggle.onclick=()=>setThreadExpanded(threadToggle.getAttribute("aria-expanded")!=="true");
function route(){
  const id=sections.includes(location.hash.slice(1))?location.hash.slice(1):"chat";
  for(const key of sections)$(key).hidden=key!==id;
  requestAnimationFrame(()=>window.scrollTo(0,0));
  for(const a of document.querySelectorAll(".studio-bar nav a")){if(a.hash==="#"+id)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
}
history.scrollRestoration="manual";
addEventListener("hashchange",route);addEventListener("popstate",route);
addEventListener("load",()=>requestAnimationFrame(()=>window.scrollTo(0,0)),{once:true});
for(const a of document.querySelectorAll(".studio-bar nav a"))a.addEventListener("click",e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();history.pushState(null,"",a.hash);route();});
route();
function node(tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;return el;}
const threads=[
  {title:"Design exploration",prompt:"How can we make the interface more focused?",answer:["Start with the primary activity, then bring tools into the workspace only when needed.","Use a continuous reading surface, contextual controls and clear feedback."],drafts:[]},
  {title:"Research notes",prompt:"What makes different apps feel unique?",answer:["Distinct navigation, density and interaction patterns create a product identity beyond its accent color."],drafts:[]}
];
let activeThread=0;
function saveThreadInput(){const t=threads[activeThread];t.input=$("prompt").value;t.intent=$("prompt-intent").value;}
function loadThreadInput(){const t=threads[activeThread];$("prompt").value=t.input||"";$("prompt-intent").value=t.intent||"Explore";}
function renderThread(){
  const thread=threads[activeThread];$("chat-title").textContent=thread.title;
  $("thread-list").replaceChildren(...threads.map((t,i)=>{const b=node("button",t.title);b.type="button";b.setAttribute("aria-pressed",String(i===activeThread));b.onclick=()=>{saveThreadInput();activeThread=i;loadThreadInput();renderThread();if(matchMedia("(max-width:40rem)").matches){setThreadExpanded(false);threadToggle.focus();}else $("thread-list").children[i].focus();};return b;}));
  const out=$("chat-drafts");out.replaceChildren();
  if(thread.prompt){out.append(node("p",thread.prompt,"prompt"));const a=node("article","");a.append(...thread.answer.map(t=>node("p",t)));out.append(a);}
  else out.append(node("p","Start a local prompt draft.","mode"));
  for(const d of thread.drafts)out.append(node("p",d,"draft"));
}
$("new-thread").onclick=()=>{saveThreadInput();threads.push({title:"Untitled "+(threads.length-1),drafts:[]});activeThread=threads.length-1;loadThreadInput();renderThread();setThreadExpanded(false);$("prompt").focus();};
$("chat-form").onsubmit=e=>{e.preventDefault();const value=$("prompt").value.trim();if(!value)return;threads[activeThread].drafts.push("Unsent · "+$("prompt-intent").value+": "+value); $("prompt").value="";saveThreadInput();renderThread();$("chat-drafts").scrollTop=$("chat-drafts").scrollHeight;$("prompt").focus();$("chat-form").scrollIntoView({block:"nearest"});};renderThread();
const conversations=[
 {name:"Design team",initial:"D",messages:[["incoming","The new layout is ready to review."],["outgoing","Great — I will check the compact view too."]]},
 {name:"Sam",initial:"S",messages:[["incoming","Thanks for the update."]]},
 {name:"Alex",initial:"A",messages:[["incoming","See you tomorrow."]]}
];
let activeConversation=0;
function switchConversation(i){conversations[activeConversation].input=$("message").value;activeConversation=i;$("message").value=conversations[i].input||"";}
function renderConversations(){
 const q=$("conversation-filter").value.trim().toLowerCase();const list=$("conversation-list");list.replaceChildren();
 conversations.forEach((c,i)=>{if(!c.name.toLowerCase().includes(q))return;const b=node("button","");b.type="button";b.setAttribute("aria-pressed",String(i===activeConversation));b.dataset.index=i;const a=node("span",c.initial,"avatar");a.setAttribute("aria-hidden","true");const label=node("span","");label.append(node("strong",c.name),node("small",c.messages.at(-1)[1]));b.append(a,label);b.onclick=()=>{switchConversation(i);renderConversations();renderMessages();list.querySelector('[data-index="'+i+'"]')?.focus();};list.append(b);});$("no-conversations").hidden=list.childElementCount>0;
}
function renderMessages(){const c=conversations[activeConversation];$("active-name").textContent=c.name;$("active-avatar").textContent=c.initial;$("message-thread").replaceChildren(node("p","Sample conversation","date-divider"),...c.messages.map(([type,txt])=>node("p",txt,type)));$("message-thread").scrollTop=$("message-thread").scrollHeight;}
$("conversation-filter").oninput=renderConversations;
$("message-form").onsubmit=e=>{e.preventDefault();const value=$("message").value.trim();if(!value)return;conversations[activeConversation].messages.push(["outgoing","Unsent preview: "+value]); $("message").value="";conversations[activeConversation].input="";renderConversations();renderMessages();$("message").focus();$("message-form").scrollIntoView({block:"nearest"});};renderConversations();renderMessages();
const photos=[...document.querySelectorAll("[data-photo]")],favorites=new Set(),viewer=$("photo-viewer");let activePhoto=0,trigger,viewerSequence=[];
function filterPhotos(){const filter=$("album-filter").value;for(const p of photos){p.hidden=!(filter==="All"||filter===p.dataset.album||(filter==="Favorites"&&favorites.has(p.dataset.photo)));p.dataset.favorite=String(favorites.has(p.dataset.photo));}const n=photos.filter(p=>!p.hidden).length;$("photo-count").textContent=n+" illustration"+(n===1?"":"s");$("empty-gallery").hidden=n!==0;}
function showPhoto(){const p=photos[activePhoto];$("photo-name").textContent=p.dataset.photo;$("photo-position").textContent=(viewerSequence.indexOf(activePhoto)+1)+" / "+viewerSequence.length;$("photo-art").replaceChildren(p.querySelector("svg").cloneNode(true));$("photo-favorite").setAttribute("aria-pressed",String(favorites.has(p.dataset.photo)));}
photos.forEach((p,i)=>p.onclick=()=>{trigger=p;viewerSequence=photos.map((p,i)=>p.hidden?-1:i).filter(i=>i>=0);activePhoto=i;showPhoto();viewer.showModal();});
function step(delta){const i=viewerSequence.indexOf(activePhoto);activePhoto=viewerSequence[(i+delta+viewerSequence.length)%viewerSequence.length];showPhoto();}
$("photo-prev").onclick=()=>step(-1);$("photo-next").onclick=()=>step(1);$("photo-favorite").onclick=()=>{const name=photos[activePhoto].dataset.photo;if(favorites.has(name))favorites.delete(name);else favorites.add(name);filterPhotos();showPhoto();};
$("album-filter").onchange=filterPhotos;
$("density").onclick=()=>{const compact=$("density").getAttribute("aria-pressed")!=="true";$("density").setAttribute("aria-pressed",String(compact));document.querySelector(".photo-grid").classList.toggle("compact",compact);};
viewer.addEventListener("close",()=>{if(trigger&&!trigger.hidden)trigger.focus();else $("album-filter").focus();});
filterPhotos();

