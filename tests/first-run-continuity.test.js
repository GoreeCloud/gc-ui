import test from "node:test";
import assert from "node:assert/strict";
import {initial,transition as t} from "../lab/first-run-state.js";
import {encode,decode,continuity,key} from "../lab/first-run-continuity.js";
const ready = () => t(t(t(initial(),"next"),"density","compact"),"next");
const complete = () => t(ready(),"next");
test("valid interrupted setup round trips without search text",()=>{
  const s=t(t(initial(),"next"),"density","compact");
  assert.deepEqual(decode(encode(s)),s);
  const q=t(complete(),"filter","sample-private-query");
  assert.equal(encode(q).includes("sample-private-query"),false);
  assert.equal(decode(encode(q)).query,"");
  assert.equal(decode(encode(q)).tip,"filter");
});
test("returning completed state and tip completion round trip",()=>{
  const s=t(t(complete(),"filter","garden"),"clear");
  assert.deepEqual(decode(encode(s)),s);
  assert.deepEqual(decode(encode(t(s,"dismiss"))),t(s,"dismiss"));
});
test("unknown versions, extra fields, malformed and impossible state fail closed",()=>{
  const r=JSON.parse(encode(complete()));
  for(const bad of [{...r,version:2},{...r,secret:"x"},{...r,density:null},
    {...r,step:0},{...r,tip:"clear"},{...r,completed:false},
    {...r,appearance:"invalid"},{...r,completed:"true"}])
    if(bad.completed!==false || bad.tip!=="filter")
      assert.equal(decode(JSON.stringify(bad)),null);
  assert.equal(decode("not-json"),null);
  assert.equal(decode(" ".repeat(513)),null);
  assert.equal(decode(null),null);
  assert.equal(decode(JSON.stringify({...r,completed:false,tip:"dismissed"})),null);
  assert.throws(()=>encode({...complete(),density:null}));
});
test("adapter saves only its own key and forgetting preserves unrelated entries",()=>{
  const values=new Map([["other","keep"]]);
  const store=continuity(()=>({getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}));
  assert.equal(store.read().status,"empty");
  assert.equal(store.save(ready()),true);
  assert.equal(values.size,2);
  assert.deepEqual(store.read(),{status:"restored",state:ready()});
  assert.equal(store.forget(),true); assert.equal(values.has(key),false);
  assert.equal(values.get("other"),"keep");
  values.set(key,"invalid");assert.equal(store.read().status,"invalid");
});
test("storage denial and failed save or removal never claim success",()=>{
  const denied=continuity(()=>{throw Error("storage unavailable")});
  assert.deepEqual(denied.read(),{status:"unavailable"});
  assert.equal(denied.save(ready()),false);assert.equal(denied.forget(),false);
  const blocked=continuity(()=>({getItem:()=>encode(ready()),setItem:()=>{throw Error("quota")},removeItem:()=>{throw Error("denied")}}));
  assert.equal(blocked.read().status,"restored");
  assert.equal(blocked.save(complete()),false);
  assert.equal(blocked.forget(),false);
});
