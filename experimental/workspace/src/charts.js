/** Bounded, dependency-free preview geometry. Data stays in the calling app. */
export const CHART_TYPES=Object.freeze(["line","area","stacked","radial","heatmap"]);
export function chartData(values,maximum=30){
  if(!Array.isArray(values)||values.length!==7||!Number.isFinite(maximum)||maximum<=0||
    !Number.isFinite(maximum*7)||Array.from(values).some(v=>!Number.isFinite(v)||v<0||v>maximum))throw new RangeError("Expected seven finite values within scale");
  const points=values.map((v,i)=>Object.freeze({x:24+i*44,y:144-v/maximum*120,value:v}));
  return Object.freeze({points:Object.freeze(points),total:values.reduce((a,b)=>a+b,0),maximum,
    capacity:maximum*values.length});
}
const NS="http://www.w3.org/2000/svg";
export function renderChart(svg,type,values){
  if(!CHART_TYPES.includes(type))throw new RangeError("Unknown chart type");
  const {points,total,capacity,maximum}=chartData(values);
  const doc=svg.ownerDocument;
  const shape=(name,attrs)=>{const el=doc.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  const nodes=[];
  if(type==="radial"){
    const percent=total/capacity*100;
    nodes.push(shape("circle",{cx:156,cy:78,r:53,fill:"none",stroke:"var(--gc-outline-soft)","stroke-width":16}));
    nodes.push(shape("circle",{cx:156,cy:78,r:53,fill:"none",stroke:"currentColor","stroke-width":16,pathLength:100,"stroke-dasharray":percent+" 100",transform:"rotate(-90 156 78)"}));
    const t=shape("text",{x:156,y:84,"text-anchor":"middle",fill:"currentColor","font-size":19});t.textContent=Math.round(percent)+"%";nodes.push(t);
  }else if(type==="heatmap"){
    for(const [i,p] of points.entries()){
      nodes.push(shape("rect",{x:12+i*44,y:52,width:36,height:52,rx:5,fill:"currentColor","fill-opacity":.15+.85*p.value/maximum,stroke:"currentColor","stroke-width":1}));
    }
  }else{
    for(const y of [24,64,104,144])nodes.push(shape("line",{x1:10,x2:318,y1:y,y2:y,stroke:"var(--gc-outline-soft)"}));
    const path=points.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ");
    if(type==="area")nodes.push(shape("path",{d:path+" L288 144 L24 144 Z",fill:"currentColor","fill-opacity":.15}));
    if(type==="line"||type==="area"){
      nodes.push(shape("path",{d:path,fill:"none",stroke:"currentColor","stroke-width":2.5,"stroke-linejoin":"round"}));
      for(const p of points)nodes.push(shape("circle",{cx:p.x,cy:p.y,r:3.5,fill:"currentColor"}));
    }else{
      for(const p of points){
        nodes.push(shape("rect",{x:p.x-12,y:24,width:24,height:p.y-24,fill:"none",stroke:"var(--gc-outline-soft)"}));
        nodes.push(shape("rect",{x:p.x-12,y:p.y,width:24,height:144-p.y,fill:"currentColor"}));
      }
    }
  }
  svg.replaceChildren(...nodes);
}
