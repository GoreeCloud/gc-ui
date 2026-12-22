// Date-only Gregorian arithmetic, independent of local timezone and DST.
const format=d=>d.toISOString().slice(0,10);
export function parseDay(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new RangeError("Expected ISO date");
 const date=new Date(value+"T00:00:00Z");
 if(!Number.isFinite(date.getTime())||format(date)!==value||date.getUTCFullYear()<1000)throw new RangeError("Invalid date");
 return date;
}
export function shiftDays(value,delta){
 if(!Number.isSafeInteger(delta))throw new RangeError("Invalid day shift");
 const d=parseDay(value);d.setUTCDate(d.getUTCDate()+delta);const result=format(d);parseDay(result);return result;
}
export function shiftMonth(value,delta){
 if(!Number.isSafeInteger(delta))throw new RangeError("Invalid month shift");
 const d=parseDay(value),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+delta);
 const last=new Date(d.getTime());last.setUTCMonth(last.getUTCMonth()+1,0);d.setUTCDate(Math.min(day,last.getUTCDate()));
 const result=format(d);parseDay(result);return result;
}
export function monthCells(value){
 const d=parseDay(value);d.setUTCDate(1);const first=format(d),offset=(d.getUTCDay()+6)%7;
 const last=new Date(d.getTime());last.setUTCMonth(last.getUTCMonth()+1,0);
 const cells=Array(offset).fill(null);
 for(let i=0;i<last.getUTCDate();i++)cells.push(shiftDays(first,i));
 while(cells.length%7)cells.push(null);
 return cells;
}
export function weekEdge(value,end=false){const offset=(parseDay(value).getUTCDay()+6)%7;return shiftDays(value,end?6-offset:-offset);}
