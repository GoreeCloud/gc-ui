import {test} from "node:test";
import assert from "node:assert/strict";
import {ATLAS_FAMILIES} from "../lab/theme-atlas.js";
import {createThemeContinuum,themeKey} from "../lab/theme-continuum.js";
function fixture(){
 const data=new Map(),writes=[];
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v);},removeItem:k=>{writes.push(k);data.delete(k);}};
 return {data,writes,storage,api:createThemeContinuum(()=>storage)};
}
test("all thirty family/mode choices restore exactly; reads never write",()=>{
 const f=fixture();assert.deepEqual(f.api.read(),{status:"empty",preference:null});
 assert.equal(f.writes.length,0);
 for(const family of ATLAS_FAMILIES)for(const mode of ["auto","light","dark"]){
  assert.equal(f.api.save(family,mode),"saved");
  assert.deepEqual(JSON.parse(f.data.get(themeKey)),{version:1,family,mode});
  const r=createThemeContinuum(()=>f.storage).read();
  assert.deepEqual(r,{status:"restored",preference:{family,mode}});
  assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.preference));
 }
 assert.equal(f.writes.length,30);assert.ok(f.writes.every(k=>k===themeKey));
});
test("rejects unknown versions, values, extra fields and malformed or oversized records without rewriting",()=>{
 const f=fixture();
 for(const raw of ["{","null","[]","42",'{"version":2,"family":"tidal","mode":"auto"}','{"version":1,"family":"__proto__","mode":"auto"}','{"version":1,"family":"tidal","mode":"system"}','{"version":1,"family":"tidal","mode":"auto","account":"private"}','{"version":1,"family":"tidal"}'," ".repeat(129)]){
  f.data.set(themeKey,raw);
  assert.deepEqual(f.api.read(),{status:"invalid",preference:null});assert.equal(f.data.get(themeKey),raw);
 }
 assert.equal(f.writes.length,0);
 for(const [family,mode] of [["constructor","light"],["tidal","invalid"],[null,"auto"]])assert.equal(f.api.save(family,mode),"invalid");
 assert.equal(f.writes.length,0);
});
test("forget touches only appearance key and verifies deletion",()=>{
 const f=fixture();f.data.set("unrelated","keep");f.api.save("dune","dark");
 assert.equal(f.api.forget(),"forgotten");assert.equal(f.api.read().status,"empty");
 assert.deepEqual([...f.data],[["unrelated","keep"]]);
});
test("denied storage, quota, corrupt readback and silent deletion failure are truthful",()=>{
 const denied=createThemeContinuum(()=>{throw Error("denied");});
 assert.equal(denied.read().status,"unavailable");assert.equal(denied.save("tidal","auto"),"unavailable");assert.equal(denied.forget(),"unavailable");
 const f=fixture();f.storage.setItem=()=>{throw Error("quota");};assert.equal(f.api.save("tidal","dark"),"unavailable");
 f.storage.setItem=()=>{};assert.equal(f.api.save("tidal","dark"),"unavailable");
 f.data.set(themeKey,'{"version":1,"family":"tidal","mode":"dark"}');f.storage.removeItem=()=>{};assert.equal(f.api.forget(),"unavailable");
 assert.throws(()=>createThemeContinuum(null),TypeError);
});
