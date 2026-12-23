// Chart numbers and geometry. No page access, storage or network.
/** Values run from oldest to newest. null means "no reading", which is not zero. */
export function checkValues(values){
 if(!Array.isArray(values)||!values.length||values.length>400||Array.from(values).some(v=>v!==null&&(!Number.isFinite(v)||v<0)))
  throw new RangeError("Expected 1 to 400 values, each zero or more, or null");
 return values;
}
/** A scale from zero in round steps, so heights can always be compared fairly. */
export function niceScale(largest,target=4){
 if(!Number.isFinite(largest)||largest<0)throw new RangeError("Expected a finite value");
 const raw=(largest||1)/target,power=10**Math.floor(Math.log10(raw));
 const step=[1,2,2.5,5,10].map(n=>n*power).find(n=>n>=raw*(1-1e-9));
 const count=Math.max(1,Math.ceil(largest/step-1e-9));
 return {max:step*count,ticks:Array.from({length:count+1},(_,i)=>Number((i*step).toPrecision(12)))};
}
/** Missing readings are counted, and left out of the average. */
export function summarize(values){
 const known=checkValues(values).filter(v=>v!==null),total=known.reduce((a,b)=>a+b,0);
 return {total,missing:values.length-known.length,average:known.length?total/known.length:null,largest:known.length?Math.max(...known):0};
}
/** One point per value, centered in equal bands. A missing reading has y null. */
export function place(values,{left,right,top,bottom,max}){
 const band=(right-left)/checkValues(values).length;
 return values.map((value,i)=>({value,x:left+band*(i+.5),y:value===null?null:bottom-value/max*(bottom-top)}));
}
/** Runs of readings. A gap breaks the line instead of being drawn across. */
export function runs(points){
 const out=[];let run=null;
 for(const p of points){if(p.y===null)run=null;else if(run)run.push(p);else out.push(run=[p]);}
 return out;
}
export const nearest=(x,{left,right,count})=>Math.min(count-1,Math.max(0,Math.floor((x-left)/((right-left)/count))));
/** Plain words for one day, used on screen and by screen readers. */
export function describe({label,value,before,unit}){
 if(value===null)return label+": no reading";
 let text=label+": "+value+" "+unit;
 if(before===undefined)return text;
 if(before===null)return text+", no earlier reading to compare";
 const d=value-before;
 return text+(d===0?", the same as before":", "+Math.abs(d)+(d>0?" more":" fewer")+" than before ("+before+")");
}
