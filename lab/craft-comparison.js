import {chartData,renderChart} from "./craft-charts.js";
export const DAY_LABELS=Object.freeze(["Day 1","Day 2","Day 3","Day 4","Day 5","Day 6","Day 7"]);
export function compareSeries(primary,baseline,day){
 const a=chartData(primary),b=chartData(baseline);
 if(!Number.isSafeInteger(day)||day<0||day>=7)throw new RangeError("Invalid day");
 return Object.freeze({primary:a.total,baseline:b.total,delta:a.total-b.total,
  daily:Object.freeze({label:DAY_LABELS[day],primary:a.points[day].value,baseline:b.points[day].value,delta:a.points[day].value-b.points[day].value})});
}
export function renderComparison(svg,primary,baseline,day,{compare=true,type="line"}={}){
 // Validate all inputs before mutating the chart.
 const result=compareSeries(primary,baseline,day);
 if(typeof compare!=="boolean"||!["line","area"].includes(type))throw new RangeError("Unsupported comparison mode");
 const a=chartData(primary),b=chartData(baseline);
 renderChart(svg,type,primary);
 const shape=(name,attrs)=>{
  const el=svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg",name);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
  return el;
 };
 if(compare){
  const path=b.points.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ");
  svg.append(shape("path",{d:path,fill:"none",stroke:"currentColor","stroke-width":2,"stroke-dasharray":"5 4"}));
 }
 const p=a.points[day];
 svg.append(shape("line",{x1:p.x,x2:p.x,y1:24,y2:144,stroke:"currentColor","stroke-dasharray":"2 4","stroke-width":1}));
 svg.append(shape("circle",{cx:p.x,cy:p.y,r:6,fill:"var(--gc-surface)",stroke:"currentColor","stroke-width":2}));
 return result;
}
