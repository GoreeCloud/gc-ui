import {test} from "node:test";
import assert from "node:assert/strict";
import {createContinuum,layoutKey} from "../lab/continuum.js";
function fixture(){
 const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 return {data,storage,api:createContinuum(()=>storage)};
}
test("explicit save and fresh-instance restore of only bounded geometry",()=>{
 const f=fixture();assert.deepEqual(f.api.read(),{status:"empty",ratio:40});
 assert.equal(f.api.save(54),"saved");
 assert.deepEqual(JSON.parse(f.data.get(layoutKey)),{version:1,ratio:54});
 assert.deepEqual(createContinuum(()=>f.storage).read(),{status:"restored",ratio:54});
 assert.equal(f.api.save(56),"invalid");assert.equal(f.api.read().ratio,54);
});
test("invalid schema, oversized data and malformed JSON recover without mutation",()=>{
 const f=fixture();
 for(const raw of ["{","null","[]",'{"version":2,"ratio":40}','{"version":1,"ratio":30.5}','{"version":1,"ratio":99}','{"version":1,"ratio":40,"file":"private"}',"x".repeat(97)]){
  f.data.set(layoutKey,raw);assert.deepEqual(f.api.read(),{status:"invalid",ratio:40});assert.equal(f.data.get(layoutKey),raw);
 }
});
test("forget removes only the dedicated key",()=>{
 const f=fixture();f.data.set("unrelated","keep");f.api.save(30);
 assert.equal(f.api.forget(),"forgotten");assert.equal(f.api.read().status,"empty");
 assert.deepEqual([...f.data],[["unrelated","keep"]]);
});
test("denied storage and silent write or deletion failure are truthful",()=>{
 const denied=createContinuum(()=>{throw Error("denied");});
 assert.deepEqual(denied.read(),{status:"unavailable",ratio:40});
 assert.equal(denied.save(40),"unavailable");assert.equal(denied.forget(),"unavailable");
 const f=fixture();f.storage.setItem=()=>{};assert.equal(f.api.save(40),"unavailable");
 f.data.set(layoutKey,'{"version":1,"ratio":40}');f.storage.removeItem=()=>{};
 assert.equal(f.api.forget(),"unavailable");
});
