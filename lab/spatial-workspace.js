// Fictional planar coordinates. No location APIs, map provider, storage or routing.
const $=id=>document.getElementById(id);
const places=Object.freeze([
 {id:"pond",n:1,x:116,y:100,title:"Pond overlook",type:"nature",description:"A quiet spot overlooking the water.",meta:"Nature · northern part of the plan"},
 {id:"garden",n:2,x:250,y:240,title:"Community garden",type:"nature",description:"A small collection of seasonal planting beds.",meta:"Nature · central part of the plan"},
 {id:"bench",n:3,x:485,y:285,title:"Meadow bench",type:"rest",description:"A shaded place to pause beside the meadow.",meta:"Rest area · southeastern part of the plan"}
]);
const levels=[1,1.5,2],clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let index=0,cx=300,cy=180,selected="pond";
const markers=$("sp-markers"),list=$("sp-list"),stage=$("sp-stage");
const visible=()=>places.filter(p=>$("sp-filter").value==="all"||p.type===$("sp-filter").value);
const current=()=>places.find(p=>p.id===selected);
function choose(id){if(!visible().some(p=>p.id===id))return;selected=id;render();}
function render(){
 const z=levels[index],w=600/z,h=360/z;
 cx=clamp(cx,w/2,600-w/2);cy=clamp(cy,h/2,360-h/2);
 const left=cx-w/2,top=cy-h/2;
 $("sp-drawing").setAttribute("viewBox",[left,top,w,h].join(" "));
 $("sp-zoom").textContent=Math.round(z*100)+"%";
 $("sp-out").setAttribute("aria-disabled",String(index===0));$("sp-in").setAttribute("aria-disabled",String(index===levels.length-1));
 for(const b of document.querySelectorAll("[data-pan]")){
  const unavailable={left:left<=0,right:left+w>=600,up:top<=0,down:top+h>=360}[b.dataset.pan];
  b.setAttribute("aria-disabled",String(unavailable));
 }
 const active=document.activeElement;
 for(const p of places){
  const marker=markers.querySelector('[data-place="'+p.id+'"]'),row=list.querySelector('[data-place="'+p.id+'"]');
  const included=visible().some(v=>v.id===p.id),x=(p.x-left)/w,y=(p.y-top)/h;
  const marginX=23/Math.max(1,stage.clientWidth),marginY=23/Math.max(1,stage.clientHeight);
  marker.style.left=(x*100)+"%";marker.style.top=(y*100)+"%";
  marker.hidden=!included||x<marginX||x>1-marginX||y<marginY||y>1-marginY;
  row.closest("li").hidden=!included;
  for(const b of [marker,row])b.setAttribute("aria-pressed",String(p.id===selected));
 }
 const item=current();$("sp-detail-title").textContent=item.title;$("sp-description").textContent=item.description;$("sp-meta").textContent=item.meta;
 const visibleMarkers=Array.from(markers.children).filter(b=>!b.hidden).length;
 $("sp-view-status").textContent=Math.round(z*100)+"% zoom · "+visibleMarkers+" of "+visible().length+" places in view";
 if(active.closest?.("[hidden]")){const replacement=list.querySelector('[data-place="'+selected+'"]');replacement.focus();}
}
for(const p of places){
 const marker=document.createElement("button");marker.type="button";marker.className="sp-marker";marker.dataset.place=p.id;marker.textContent=p.n;marker.setAttribute("aria-label",p.title);markers.append(marker);
 const li=document.createElement("li"),b=document.createElement("button"),n=document.createElement("span"),label=document.createElement("span");
 b.type="button";b.className="gc-button gc-button--quiet gc-compose-row-action";b.dataset.place=p.id;n.className="sp-number";n.textContent=p.n;n.setAttribute("aria-hidden","true");label.textContent=p.title;b.append(n,label);li.append(b);list.append(li);
}
for(const container of [markers,list])container.addEventListener("click",e=>{const b=e.target.closest("[data-place]");if(b&&!b.closest("[hidden]"))choose(b.dataset.place);});
$("sp-filter").addEventListener("change",()=>{if(!visible().some(p=>p.id===selected))selected=visible()[0].id;render();});
function zoom(delta){const next=clamp(index+delta,0,levels.length-1);if(next===index)return;index=next;render();}
$("sp-in").addEventListener("click",()=>zoom(1));$("sp-out").addEventListener("click",()=>zoom(-1));
$("sp-reset").addEventListener("click",()=>{index=0;cx=300;cy=180;render();});
$("sp-center").addEventListener("click",()=>{const p=current();cx=p.x;cy=p.y;render();});
for(const b of document.querySelectorAll("[data-pan]"))b.addEventListener("click",()=>{if(b.getAttribute("aria-disabled")==="true")return;const z=levels[index];cx+=({left:-1,right:1}[b.dataset.pan]||0)*90/z;cy+=({up:-1,down:1}[b.dataset.pan]||0)*54/z;render();});
$("sp-theme").addEventListener("change",e=>{if(["light","dark","auto"].includes(e.target.value))document.documentElement.dataset.gcTheme=e.target.value;});
let frame=0,lastWidth=-1;
new ResizeObserver(()=>{if(stage.clientWidth===lastWidth)return;lastWidth=stage.clientWidth;if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}).observe(stage);
render();
