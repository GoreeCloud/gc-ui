import {test} from "node:test";
import assert from "node:assert/strict";
import {createActionRegistry} from "../lab/action-registry.js";
import {createActionSurfaceAdapter} from "../lab/action-surfaces.js";
import {createActionLens} from "../lab/action-lens.js";
const ids=["files.favorite","files.undo","files.redo","files.sync","files.hidden"];
function fixture(overrides={}){
 let key="1:travel",kind="selected",runs=[];
 const states=new Map(ids.map(id=>[id,"enabled"]));states.set("files.sync","planned");states.set("files.hidden","hidden");
 const registry=createActionRegistry({actions:ids.map(id=>({id,label:id,surfaces:["lens","toolbar"],run(){runs.push(id)}})),availability:id=>states.get(id)});
 const adapter=createActionSurfaceAdapter(registry);
 const rules=ids.map(id=>({id,when:c=>c.kind==="selected",reason:"Relevant to your selection"}));
 const lens=createActionLens({registry,adapter,context:()=>({key,kind}),rules,...overrides});
 return {lens,registry,states,runs,change(k,t="selected"){key=k;kind=t}};
}
test("only enabled explicitly allowed actions in deterministic bounded order",()=>{
 const {lens,states}=fixture();
 assert.deepEqual(lens.snapshot().items.map(x=>x.id),ids.slice(0,3));
 states.set(ids[0],"disabled");assert.deepEqual(lens.snapshot().items.map(x=>x.id),ids.slice(1,3));
});
test("context change prevents stale target invocation",async()=>{
 const f=fixture(),p=f.lens.snapshot();f.change("2:recipes");
 assert.equal((await f.lens.invoke(p,ids[0])).status,"stale");assert.deepEqual(f.runs,[]);
});
test("fresh availability is rechecked and projection cannot be forged",async()=>{
 const f=fixture(),p=f.lens.snapshot();f.states.set(ids[0],"hidden");
 assert.equal((await f.lens.invoke(p,ids[0])).status,"unavailable");
 assert.equal((await f.lens.invoke({...p},ids[1])).status,"unavailable");
 assert.equal((await f.lens.invoke(p,ids[3])).status,"unavailable");assert.deepEqual(f.runs,[]);
});
test("explicit invocation uses existing registry and obeys cancellation",async()=>{
 const f=fixture(),p=f.lens.snapshot(),c=new AbortController();c.abort();
 assert.equal((await f.lens.invoke(p,ids[0],{signal:c.signal})).status,"cancelled");
 assert.deepEqual(f.runs,[]);assert.equal((await f.lens.invoke(p,ids[0])).status,"completed");
 assert.deepEqual(f.runs,[ids[0]]);
});
test("invalid or throwing context fails closed; disposal prevents new execution",async()=>{
 const f=fixture();let p=f.lens.snapshot();f.change("","selected");assert.deepEqual(f.lens.snapshot().items,[]);
 assert.equal((await f.lens.invoke(p,ids[0])).status,"stale");
 f.lens.dispose();assert.equal((await f.lens.invoke(p,ids[0])).status,"unavailable");
 assert.deepEqual(fixture({context(){throw Error("private")}}).lens.snapshot().items,[]);
});
test("rules are bounded, unique, literal and immutable",()=>{
 const f=fixture();const rule={id:ids[0],when:()=>true,reason:"A reason",label:"Add favorite"};
 const lens=createActionLens({registry:f.registry,adapter:createActionSurfaceAdapter(f.registry),context:()=>({key:"1",kind:"selected"}),rules:[rule]});
 rule.reason="changed";const p=lens.snapshot();assert.equal(p.items[0].reason,"A reason");
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.items)&&Object.isFrozen(p.items[0]));
 assert.throws(()=>fixture({rules:[rule,rule]}),TypeError);
 assert.throws(()=>fixture({limit:4}),TypeError);
});

test("contextual labels and accidental async providers fail closed",async()=>{
 const f=fixture(),rule={id:ids[0],when:()=>true,reason:"Selected file",label:c=>c.kind==="favorite"?"Remove favorite":"Add favorite"};
 let kind="file";
 const lens=createActionLens({registry:f.registry,adapter:createActionSurfaceAdapter(f.registry),context:()=>({key:kind,kind}),rules:[rule]});
 assert.equal(lens.snapshot().items[0].label,"Add favorite");kind="favorite";assert.equal(lens.snapshot().items[0].label,"Remove favorite");
 assert.deepEqual(fixture({context:()=>Promise.reject(Error("private"))}).lens.snapshot().items,[]);
 assert.deepEqual(fixture({rules:[{...rule,when:()=>Promise.reject(Error("private"))}]}).lens.snapshot().items,[]);
 assert.deepEqual(fixture({rules:[{...rule,label:()=>Promise.reject(Error("private"))}]}).lens.snapshot().items,[]);
 await new Promise(resolve=>setImmediate(resolve));
});
