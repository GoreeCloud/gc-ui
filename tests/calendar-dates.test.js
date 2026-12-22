import test from "node:test";
import assert from "node:assert/strict";
import {parseDay,shiftDays,shiftMonth,monthCells,weekEdge} from "../lab/calendar-dates.js";
test("strict date parsing and Gregorian boundaries",()=>{
 for(const v of ["2026-02-29","2026-04-31","2026-2-01","0000-01-01","2026-12-10T00:00:00Z",null])assert.throws(()=>parseDay(v));
 assert.equal(shiftDays("2028-02-28",1),"2028-02-29");
 assert.equal(shiftDays("2026-12-31",1),"2027-01-01");
 assert.equal(shiftMonth("2026-01-31",1),"2026-02-28");
 assert.equal(shiftMonth("2028-03-31",-1),"2028-02-29");
 assert.equal(weekEdge("2026-12-10"),"2026-12-07");assert.equal(weekEdge("2026-12-10",true),"2026-12-13");
});
test("400-year Gregorian cycle produces complete Monday-first month grids",()=>{
 let count=0;
 for(let y=2000;y<2400;y++)for(let m=1;m<=12;m++){
 const first=y+"-"+String(m).padStart(2,"0")+"-01",cells=monthCells(first),days=cells.filter(Boolean);
 assert.equal(cells.length%7,0);assert.equal(cells.indexOf(first),(parseDay(first).getUTCDay()+6)%7);
 assert.equal(days[0],first);assert.equal(days.at(-1).slice(0,7),first.slice(0,7));
 assert.equal(shiftDays(days.at(-1),1),shiftMonth(first,1));
 for(let i=1;i<days.length;i++)assert.equal(shiftDays(days[i-1],1),days[i]);
 count++;
 }
 assert.equal(count,4800);
});
