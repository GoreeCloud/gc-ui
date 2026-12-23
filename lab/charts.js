// Invented readings: minutes outside per day. Nothing is stored or sent.
import {niceScale,summarize,place,runs,nearest,describe} from "./chart-model.js";
const $=id=>document.getElementById("ch-"+id);
const readings=[31,44,28,52,60,75,38,22,47,35,null,58,81,66,29,41,50,33,46,72,90,37,26,48,55,40,63,84,57,30,
 45,39,24,51,68,79,62,34,43,29,56,49,88,70,36,52,41,27,60,null,74,58,33,45,38,54,47,77,92,64];
const last=Date.UTC(2026,11,20),DAY=864e5,long=new Intl.DateTimeFormat("en",{weekday:"long",month:"long",day:"numeric",timeZone:"UTC"});
const short=new Intl.DateTimeFormat("en",{weekday:"short",timeZone:"UTC"}),date=new Intl.DateTimeFormat("en",{month:"short",day:"numeric",timeZone:"UTC"});
const plot=$("plot"),slider=$("day"),NS="http://www.w3.org/2000/svg";
let days=7,values=[],before=[],box=null,chosen=6;
const when=i=>new Date(last-(days-1-i)*DAY);
const node=(name,attrs,text)=>{const e=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;};
const path=run=>run.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join("");
const column=(x,y,w,bottom)=>{const r=Math.min(4,w/2,bottom-y);return "M"+x+" "+bottom+"V"+(y+r)+"q0 "+-r+" "+r+" "+-r+"H"+(x+w-r)+"q"+r+" 0 "+r+" "+r+"V"+bottom+"Z";};
function draw(){
 const width=plot.clientWidth,height=plot.clientHeight;if(!width||!height)return;
 const compare=$("compare").checked,shape=$("shape").value;
 const scale=niceScale(Math.max(summarize(values).largest,compare?summarize(before).largest:0));
 box={left:36,right:width-8,top:12,bottom:height-26,max:scale.max,count:days};
 const now=place(values,box),then=place(before,box),band=(box.right-box.left)/days,out=[],at=now[chosen];
 // Line the slider handle (16px) up with the day it chooses.
 slider.style.inlineSize=(box.right-box.left-band+16)+"px";slider.style.marginInlineStart=(box.left+band/2-8)+"px";
 if(shape==="columns")out.push(node("rect",{class:"ch-band",x:at.x-band/2,y:box.top,width:band,height:box.bottom-box.top,rx:4}));
 for(const t of scale.ticks){
  const y=box.bottom-t/box.max*(box.bottom-box.top);
  out.push(node("line",{class:"ch-grid",x1:box.left,x2:box.right,y1:y,y2:y}),node("text",{x:box.left-8,y:y+4,"text-anchor":"end"},t));
 }
 const every=Math.ceil((days===7?34:64)/band);
 for(let i=days-1;i>=0;i-=every)out.push(node("text",{x:Math.min(now[i].x,box.right-(days===7?12:18)),y:height-6,"text-anchor":"middle"},(days===7?short:date).format(when(i))));
 if(shape==="columns"){
  const w=Math.max(3,Math.min(24,band*.6));
  for(const p of now)if(p.y===null)out.push(node("text",{x:p.x,y:box.bottom-6,"text-anchor":"middle"},"–"));else if(p.value)out.push(node("path",{class:"ch-column",d:column(p.x-w/2,p.y,w,box.bottom)}));
  if(compare)for(const p of then)if(p.y!==null){const d="M"+(p.x-band*.42)+" "+p.y+"H"+(p.x+band*.42);out.push(node("path",{class:"ch-halo",d}),node("path",{class:"ch-before","data-mark":"",d}));}
 }else{
  out.push(node("line",{class:"ch-guide",x1:at.x,x2:at.x,y1:box.top,y2:box.bottom}));
  if(compare)for(const run of runs(then))out.push(run.length>1?node("path",{class:"ch-before",d:path(run)}):node("circle",{class:"ch-before",cx:run[0].x,cy:run[0].y,r:3}));
  for(const run of runs(now)){
   if(shape==="area"&&run.length>1)out.push(node("path",{class:"ch-fill",d:path(run)+"L"+run.at(-1).x+" "+box.bottom+"L"+run[0].x+" "+box.bottom+"Z"}));
   out.push(run.length>1?node("path",{class:"ch-line",d:path(run)}):node("circle",{class:"ch-dot",cx:run[0].x,cy:run[0].y,r:4}));
  }
  if(at.y!==null)out.push(node("circle",{class:"ch-ring",cx:at.x,cy:at.y,r:6}));
 }
 plot.replaceChildren(...out);
}
function read(){
 const text=describe({label:long.format(when(chosen)),value:values[chosen],before:$("compare").checked?before[chosen]:undefined,unit:"minutes"});
 slider.value=chosen;slider.setAttribute("aria-valuetext",text);$("reading").textContent=text;
}
function refresh(){
 days=Number($("days").value);values=readings.slice(-days);before=readings.slice(-2*days,-days);
 const compare=$("compare").checked,a=summarize(values),b=summarize(before),change=Math.round(a.average)-Math.round(b.average);
 slider.max=days-1;chosen=Math.min(chosen,days-1);
 $("average").textContent=Math.round(a.average);
 $("change").textContent=change===0?"The same as the "+days+" days before":Math.abs(change)+(change>0?" more":" fewer")+" than the "+days+" days before";
 $("change").hidden=$("legend").hidden=!compare;$("now").textContent="Last "+days+" days";$("then").textContent=days+" days before";
 $("key").toggleAttribute("data-mark",$("shape").value==="columns");
 const missing=a.missing+(compare?b.missing:0);
 $("note").hidden=!missing;$("note").textContent=missing+(missing===1?" day has":" days have")+" no reading and "+(missing===1?"is":"are")+" left out of the average.";
 $("values").replaceChildren(...values.map((v,i)=>{
  const tr=document.createElement("tr"),th=document.createElement("th");th.scope="row";th.textContent=date.format(when(i));tr.append(th);
  for(const n of compare?[v,before[i]]:[v]){const td=document.createElement("td");td.textContent=n??"No reading";tr.append(td);}
  return tr;
 }));
 document.querySelector(".ch-old").hidden=!compare;read();draw();
}
function choose(i){if(i!==chosen){chosen=i;read();draw();}}
const point=e=>{if(box)choose(nearest(e.clientX-plot.getBoundingClientRect().left,box));};
plot.addEventListener("pointermove",point);plot.addEventListener("pointerdown",point);
slider.addEventListener("input",()=>choose(Number(slider.value)));
$("days").addEventListener("change",()=>{chosen=Number($("days").value)-1;refresh();});
for(const id of ["shape","compare"])$(id).addEventListener("change",refresh);
for(const [id,key] of [["theme","gcTheme"],["accent","gcAccent"]])$(id).addEventListener("change",e=>{document.documentElement.dataset[key]=e.target.value;});
// Redraw on the next frame: drawing inside the resize step makes WebKit report a loop.
let frame=0;
new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}).observe(plot);
refresh();
