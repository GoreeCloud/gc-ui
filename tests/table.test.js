import { test } from "node:test";
import assert from "node:assert/strict";
import { initSortableTable } from "../src/table.js";
import { readFileSync } from "node:fs";

function el(attrs={}) {
  const handlers=new Map();
  return {attrs:{...attrs},textContent:"",
    getAttribute(k){return this.attrs[k]??null},
    setAttribute(k,v){this.attrs[k]=String(v)},
    addEventListener(k,f){const s=handlers.get(k)||new Set();s.add(f);handlers.set(k,s)},
    removeEventListener(k,f){handlers.get(k)?.delete(f)},
    emit(k){for(const cb of handlers.get(k)||[])cb()},
    querySelector(){return this.button||null}};
}
function fixture(data) {
  const types=["text","number","date"];
  const headers=types.map(type=>{const h=el();h.button=el({"data-gc-sort":type});return h});
  const rows=data.map(values=>({cells:values.map(value=>{const c=el();c.textContent=value;return c})}));
  const body={rows:rows.slice(),append(...items){this.rows=[...items]}};
  const table={ownerDocument:{documentElement:{lang:"en"}},
    querySelectorAll:()=>headers,querySelector:k=>k==="tbody"?body:null};
  return {table,headers,rows,body};
}
test("text labels sort numerically and ties keep insertion order",()=>{
  const f=fixture([["Item 10","2","2026-01-01"],["Item 2","2","2026-01-02"],["Item 2","3","2026-01-03"]]);
  const change=[];
  const api=initSortableTable(f.table,{onSort:s=>change.push(s)});
  f.headers[0].button.emit("click");
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[2],f.rows[0]]);
  assert.equal(f.headers[0].attrs["aria-sort"],"ascending");
  f.headers[0].button.emit("click");
  assert.deepEqual(f.body.rows,[f.rows[0],f.rows[1],f.rows[2]]);
  assert.equal(f.headers[0].attrs["aria-sort"],"descending");
  api.reset();
  assert.deepEqual(f.body.rows,f.rows);
  assert.equal(f.headers[0].attrs["aria-sort"],"none");
  assert.equal(change.length,3);
  api.dispose();
  f.headers[0].button.emit("click");
  assert.deepEqual(f.body.rows,f.rows);
  assert.throws(()=>api.sortBy(0),/disposed/);
});
test("numeric and strict ISO dates keep missing or malformed cells last",()=>{
  const f=fixture([["B","10","2026-01-03"],["A","-2","2026-01-01"],["C","","bad"],["D","4","2026-02-30"]]);
  const api=initSortableTable(f.table);
  api.sortBy(1);
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[3],f.rows[0],f.rows[2]]);
  api.sortBy(1,"descending");
  assert.deepEqual(f.body.rows,[f.rows[0],f.rows[3],f.rows[1],f.rows[2]]);
  api.sortBy(2);
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[0],f.rows[2],f.rows[3]]);
  api.dispose();
});
test("ISO years 0000 through 0099 sort as their actual Gregorian years",()=>{
  const f=fixture([
    ["Later","1","0099-12-31"],
    ["Earlier","2","0004-02-29"],
    ["Modern","3","2026-01-01"],
    ["Invalid","4","0005-02-30"]
  ]);
  const api=initSortableTable(f.table);
  api.sortBy(2);
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[0],f.rows[2],f.rows[3]]);
  api.sortBy(2,"descending");
  assert.deepEqual(f.body.rows,[f.rows[2],f.rows[0],f.rows[1],f.rows[3]]);
  api.dispose();
});

test("data-sort-value overrides formatted cell text",()=>{
  const f=fixture([["A","$5","2026-01-01"],["B","$20","2026-01-02"]]);
  f.rows[0].cells[1].setAttribute("data-sort-value","5");
  f.rows[1].cells[1].setAttribute("data-sort-value","20");
  const api=initSortableTable(f.table);api.sortBy(1,"descending");
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[0]]);
  api.dispose();
});
test("malformed markup and unsupported sort requests fail closed",()=>{
  assert.throws(()=>initSortableTable(null),TypeError);
  const f=fixture([["A","1","2026-01-01"]]);
  assert.throws(()=>initSortableTable(f.table,{onSort:3}),TypeError);
  f.headers[0].button.setAttribute("data-gc-sort","unsupported");
  assert.throws(()=>initSortableTable(f.table),RangeError);
  f.headers[0].button.setAttribute("data-gc-sort","text");
  const api=initSortableTable(f.table);
  assert.throws(()=>api.sortBy(99),RangeError);
  assert.throws(()=>api.sortBy(0,"neither"),RangeError);
  api.dispose();
});


test("refresh preserves active sort across inserted and removed data rows",()=>{
  const f=fixture([["Delta","4","2026-04-04"],["Alpha","1","2026-01-01"],["Charlie","3","2026-03-03"]]);
  const observed=[];
  const api=initSortableTable(f.table,{onSort:state=>observed.push(state)});
  api.sortBy(0);
  const beta={cells:[...["Beta","2","2026-02-02"]].map(textContent=>({textContent,getAttribute:()=>null}))};
  f.body.rows.push(beta);
  f.body.rows=f.body.rows.filter(row=>row!==f.rows[0]); // External removal.
  assert.equal(api.refresh(),3);
  assert.deepEqual(f.body.rows,[f.rows[1],beta,f.rows[2]]);
  assert.equal(f.headers[0].getAttribute("aria-sort"),"ascending");
  assert.equal(observed.at(-1).rows.length,3);
  api.reset();
  assert.deepEqual(f.body.rows,[f.rows[1],f.rows[2],beta],
    "Reset must retain original survivor ordering plus new insertion order");
  assert.equal(observed.at(-1).direction,"none");
  assert.equal(api.refresh(),3);
  api.dispose();
  assert.throws(()=>api.refresh(),/disposed/);
});

test("sortBy/reset automatically reconcile rows inserted after initialization",()=>{
  const f=fixture([["B","2","2026-01-02"],["A","1","2026-01-01"]]);
  const inserted={cells:[...["A","1","2026-01-03"]].map(textContent=>({textContent,getAttribute:()=>null}))};
  const api=initSortableTable(f.table);
  f.body.rows.push(inserted);
  api.sortBy(0);
  assert.deepEqual(f.body.rows,[f.rows[1],inserted,f.rows[0]],
    "New equal-valued rows must retain deterministic insertion-order ties");
  api.reset();
  assert.deepEqual(f.body.rows,[f.rows[0],f.rows[1],inserted]);
  f.body.rows.splice(1,1);
  api.reset();
  assert.deepEqual(f.body.rows,[f.rows[0],inserted],"Removed rows must not reappear");
  api.dispose();
});

test("refresh preserves descending date sort and reports zero rows safely",()=>{
  const f=fixture([["Later","4","2026-04-01"],["Earlier","3","2026-03-01"]]);
  const api=initSortableTable(f.table);
  api.sortBy(2,"descending");
  const newRow={cells:[...["Newest","5","2026-05-01"]].map(textContent=>({textContent,getAttribute:()=>null}))};
  f.body.rows.unshift(newRow);
  assert.equal(api.refresh(),3);
  assert.deepEqual(f.body.rows,[newRow,f.rows[0],f.rows[1]]);
  f.body.rows=[];
  assert.equal(api.refresh(),0);
  assert.deepEqual(f.body.rows,[]);
  api.reset();
  assert.deepEqual(f.body.rows,[]);
  api.dispose();
});

test("public TypeScript declaration includes the dynamic table refresh return count",()=>{
  const declaration=readFileSync(new URL("../src/index.d.ts",import.meta.url),"utf8");
  const signature=declaration.split("export declare function initSortableTable")[1]
    ?.split("export declare function initTreeView")[0];
  assert.match(signature,/refresh:\s*\(\)\s*=>\s*number/);
});

test("focused sort headers reveal inside their own horizontal viewport and clean up",()=>{
 const f=fixture([["A","1","2026-01-01"]]);
 const frames=new Map(),deltas=[];let id=0,left=300;
 const button=f.headers[2].button;
 button.getBoundingClientRect=()=>({left,right:left+80,width:80});
 const wrap={clientLeft:1,clientWidth:320,scrollWidth:420,getBoundingClientRect:()=>({left:10}),
   scrollBy(o){deltas.push(o);left-=o.left}};
 f.table.closest=()=>wrap;
 f.table.ownerDocument.activeElement=button;
 f.table.ownerDocument.defaultView={requestAnimationFrame(cb){frames.set(++id,cb);return id},cancelAnimationFrame(n){frames.delete(n)}};
 const api=initSortableTable(f.table);
 button.emit("focus");assert.equal(deltas[0].left,49);assert.equal(deltas[0].top,0);
 button.emit("focus");assert.equal(frames.size,1);
 let [n,cb]=[...frames][0];frames.delete(n);cb();assert.equal(deltas.length,1);
 left=-8;button.emit("focus");assert.equal(deltas.at(-1).left,-19);
 f.table.ownerDocument.activeElement=null;button.emit("click");assert.equal(deltas.length,2);
 api.dispose();assert.equal(frames.size,0);
 f.table.ownerDocument.activeElement=button;left=300;button.emit("focus");assert.equal(deltas.length,2);
});

test("focus reveal includes the fitting column and falls back for a wide column",()=>{
 const f=fixture([["A","1","2026-01-01"]]),button=f.headers[2].button;
 let x=285,width=100;const moves=[];
 button.getBoundingClientRect=()=>({left:x,right:x+55,width:55});
 f.headers[2].getBoundingClientRect=()=>({left:x-12,right:x-12+width,width});
 f.table.closest=()=>({clientLeft:1,clientWidth:320,scrollWidth:500,getBoundingClientRect:()=>({left:10}),scrollBy(o){moves.push(o.left);x-=o.left}});
 f.table.ownerDocument.activeElement=button;
 const api=initSortableTable(f.table);
 button.emit("focus");assert.deepEqual(moves,[42]);
 width=500;x=285;button.emit("focus");assert.deepEqual(moves,[42,9]);
 api.dispose();
});
