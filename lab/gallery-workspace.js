// Original local vector scenes, no media files, permissions or persistence.
const $=id=>document.getElementById(id),ns="http://www.w3.org/2000/svg";
const scenes=Object.freeze([
 {id:"hills",name:"Quiet hills",album:"nature",description:"Soft green hills under a warm sun.",sky:"#e5dfc8",shapes:[["circle",{cx:242,cy:48,r:28,fill:"#e5b96e"}],["path",{d:"M0 160Q85 42 180 140T320 86V200H0Z",fill:"#72937a"}],["path",{d:"M0 184Q80 112 180 175T320 132V200H0Z",fill:"#3e6655"}]]},
 {id:"lake",name:"Blue hour",album:"nature",description:"Blue mountains reflected in a still lake.",sky:"#b7c9db",shapes:[["path",{d:"M0 119L70 45 130 119 220 22 320 119Z",fill:"#526b8b"}],["rect",{x:0,y:119,width:320,height:81,fill:"#789fb1"}],["path",{d:"M0 149H320M30 174H245M95 189H290",stroke:"#c7dce3","stroke-width":3}]]},
 {id:"vase",name:"Clay and light",album:"objects",description:"A terracotta vase against a pale wall.",sky:"#e9decd",shapes:[["rect",{x:0,y:158,width:320,height:42,fill:"#cbb89b"}],["path",{d:"M139 45H181L179 80Q223 112 196 158H124Q97 112 141 80Z",fill:"#a55d42"}],["path",{d:"M160 45Q145 12 112 15M160 45Q172 10 210 20",fill:"none",stroke:"#526e55","stroke-width":4}]]},
 {id:"window",name:"Morning window",album:"objects",description:"A geometric window with warm afternoon light.",sky:"#d9cfc1",shapes:[["rect",{x:69,y:24,width:182,height:138,rx:4,fill:"#667d85"}],["rect",{x:80,y:35,width:160,height:116,fill:"#dce7d9"}],["path",{d:"M160 35V151M80 93H240",stroke:"#667d85","stroke-width":8}],["path",{d:"M80 151H240L320 200H0Z",fill:"#eacb8c"}]]}
]);
const favorites=new Set(["lake"]);let active=null,sequence=[],invoker=null;
const visible=()=>scenes.filter(s=>$("gw-album").value==="all"||($("gw-album").value==="favorites"?favorites.has(s.id):s.album===$("gw-album").value));
function shape(name,attrs){const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
function artwork(scene,detail=false,meaningful=false){
 const svg=shape("svg",{viewBox:detail?"80 50 160 100":"0 0 320 200",preserveAspectRatio:"xMidYMid meet"});
 if(meaningful){svg.setAttribute("role","img");svg.setAttribute("aria-label",scene.description);}else svg.setAttribute("aria-hidden","true");
 svg.append(shape("rect",{width:320,height:200,fill:scene.sky}));for(const [name,attrs] of scene.shapes)svg.append(shape(name,attrs));return svg;
}
function renderGrid(){
 const items=visible();$("gw-count").textContent=items.length+" artwork"+(items.length===1?"":"s");$("gw-empty").hidden=items.length!==0;
 $("gw-grid").replaceChildren(...items.map(s=>{
 const li=document.createElement("li"),b=document.createElement("button"),label=document.createElement("span"),title=document.createElement("span"),mark=document.createElement("span");
 b.type="button";b.className="gc-button gc-button--quiet";b.dataset.art=s.id;b.setAttribute("aria-label",s.name+(favorites.has(s.id)?", favorite":""));label.className="gw-caption";title.textContent=s.name;mark.textContent=favorites.has(s.id)?"★":"";mark.setAttribute("aria-hidden","true");label.append(title,mark);b.append(artwork(s),label);li.append(b);return li;
 }));
}
function renderViewer(){
 if(!active)return;const s=scenes.find(s=>s.id===active),index=sequence.indexOf(active);
 $("gw-title").textContent=s.name;$("gw-position").textContent=(index+1)+" of "+sequence.length;
 $("gw-position").setAttribute("aria-label",s.name+", "+(index+1)+" of "+sequence.length);
 $("gw-stage").replaceChildren(artwork(s,$("gw-zoom").value==="detail",true));
 $("gw-favorite").setAttribute("aria-pressed",String(favorites.has(active)));
 $("gw-favorite").textContent=favorites.has(active)?"Remove favorite":"Favorite";
 $("gw-prev").setAttribute("aria-disabled",String(index===0));$("gw-next").setAttribute("aria-disabled",String(index===sequence.length-1));
 $("gw-type").textContent=s.album==="nature"?"Nature":"Objects";$("gw-description").textContent=s.description;
}
function open(id){if(active||!visible().some(s=>s.id===id))return;sequence=visible().map(s=>s.id);active=id;invoker=id;$("gw-zoom").value="fit";$("gw-details").hidden=true;$("gw-info").setAttribute("aria-expanded","false");$("gw-browse").hidden=true;$("gw-viewer").hidden=false;renderViewer();$("gw-title").focus();}
function close(){if(!active)return;active=null;sequence=[];$("gw-viewer").hidden=true;$("gw-browse").hidden=false;renderGrid();($("gw-grid").querySelector('[data-art="'+invoker+'"]')||$("gw-heading")).focus();invoker=null;}
function step(delta){if(!active)return;const i=sequence.indexOf(active)+delta;if(i<0||i>=sequence.length)return;active=sequence[i];$("gw-zoom").value="fit";renderViewer();$("gw-status").textContent=$("gw-title").textContent+", "+$("gw-position").textContent;}
$("gw-grid").addEventListener("click",e=>{const b=e.target.closest("button[data-art]");if(b)open(b.dataset.art);});
$("gw-album").addEventListener("change",()=>{if(!active)renderGrid();});
$("gw-density").addEventListener("change",()=>{$("gw-grid").dataset.density=$("gw-density").value==="large"?"large":"standard";});
$("gw-back").addEventListener("click",close);$("gw-prev").addEventListener("click",()=>step(-1));$("gw-next").addEventListener("click",()=>step(1));
$("gw-zoom").addEventListener("change",renderViewer);
$("gw-info").addEventListener("click",()=>{if(!active)return;const details=$("gw-details");details.hidden=!details.hidden;$("gw-info").setAttribute("aria-expanded",String(!details.hidden));});
$("gw-favorite").addEventListener("click",()=>{if(!active)return;if(favorites.has(active))favorites.delete(active);else favorites.add(active);renderViewer();$("gw-status").textContent=favorites.has(active)?"Added to favorites for this session.":"Removed from favorites.";});
document.addEventListener("keydown",e=>{if(active&&e.key==="Escape"&&!e.defaultPrevented&&!e.isComposing){e.preventDefault();close();}});
$("gw-theme").addEventListener("change",e=>{if(["light","dark","auto"].includes(e.target.value))document.documentElement.dataset.gcTheme=e.target.value;});
renderGrid();
