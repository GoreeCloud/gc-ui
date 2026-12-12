import {test} from "node:test";
import assert from "node:assert/strict";
import {createActionRegistry,createPaletteActionHandler} from "../lab/action-registry.js";
import {initCommandPalette} from "../src/commands.js";
const action = (overrides={}) => ({id:"files.refresh",label:"Résumé files",keywords:"reload",surfaces:["palette","toolbar"],run(){},...overrides});
const setup = (actions=[action()],availability=()=>"enabled") => createActionRegistry({actions,availability});
const invoke = (r,options={}) => r.invoke("files.refresh",{surface:"palette",...options});
const flush = () => new Promise(resolve=>setImmediate(resolve));
test("uses actual GC UI normalized matcher and scopes surfaces",()=>{
  const r=setup();
  assert.equal(r.list({surface:"palette",query:"RE\\u0301SUME\\u0301".replaceAll("\\u0301","\u0301")})[0].id,"files.refresh");
  assert.equal(r.list({surface:"toolbar",query:"reload"}).length,1);
  assert.equal(r.list({surface:"menu"}).length,0);
  assert.equal(r.list({surface:"palette",query:"("}).length,0);
});
test("descriptor and projection immutability",()=>{
  const a=action(),r=setup([a]);a.label="changed";a.surfaces.push("menu");
  const list=r.list({surface:"palette"});
  assert.equal(list[0].label,"Résumé files");assert.ok(Object.isFrozen(list)&&Object.isFrozen(list[0]));
  assert.equal(r.list({surface:"menu"}).length,0);
});
test("rejects invalid descriptors, duplicate ids and invalid queries",async()=>{
  for(const a of [action({id:"../bad"}),action({surfaces:["palette","palette"]}),action({run:null}),action({label:""}),action({surfaces:["invalid"]})])
    assert.throws(()=>setup([a]),TypeError);
  assert.throws(()=>setup([action(),action()]),TypeError);
  assert.throws(()=>setup().list({surface:"palette",query:"a".repeat(257)}),TypeError);
  await assert.rejects(invoke(setup(),{signal:{aborted:false}}),TypeError);
});
test("hidden, unknown and excluded actions are indistinguishable",async()=>{
  let n=0;const r=setup([action({run(){n++}})],()=>"hidden");
  assert.deepEqual(r.list({surface:"palette"}),[]);
  for(const out of [await invoke(r),await r.invoke("unknown",{surface:"palette"}),await invoke(r,{surface:"menu"})])assert.deepEqual(out,{status:"unavailable"});
  assert.equal(n,0);
});
test("state is rechecked at invocation; unfinished actions never run",async()=>{
  let state="enabled",n=0;const r=setup([action({run(){n++}})],()=>state);
  assert.equal(r.list({surface:"palette"})[0].state,"enabled");
  for(state of ["disabled","planned","in-development","unavailable"]){assert.equal((await invoke(r)).status,state);assert.equal(r.list({surface:"palette"})[0].state,state)}
  assert.equal(n,0);
});
test("bad and asynchronous availability fails closed without unhandled rejection",async()=>{
  for(const availability of [()=>true,()=>Promise.resolve("enabled"),()=>Promise.reject(Error("private")),()=>{throw Error("private")}]) {
    const r=setup([action()],availability);assert.deepEqual(r.list({surface:"palette"}),[]);assert.equal((await invoke(r)).status,"unavailable");
  }
  await flush();
});
test("duplicate lock is shared across surfaces and retained until actual settlement",async()=>{
  let finish,n=0;const r=setup([action({run(){n++;return new Promise(resolve=>finish=resolve)}})]);
  const c=new AbortController();const p=invoke(r,{signal:c.signal});c.abort();
  assert.equal(r.list({surface:"toolbar"})[0].busy,true);
  assert.equal((await invoke(r,{surface:"toolbar"})).status,"busy");assert.equal(n,1);
  finish();assert.equal((await p).status,"cancelled");assert.equal(r.list({surface:"toolbar"})[0].busy,false);
});
test("returns completed only after settlement, redacts failure and releases lock",async()=>{
  let fail=true;const r=setup([action({run(){if(fail)throw Error("secret")}})]);
  assert.deepEqual(await invoke(r),{status:"failed"});fail=false;
  assert.deepEqual(await invoke(r),{status:"completed"});
});
test("pre-aborted action never runs; rejected aborted action is cancelled",async()=>{
  let n=0;const c=new AbortController();c.abort();assert.equal((await invoke(setup([action({run(){n++}})]),{signal:c.signal})).status,"cancelled");assert.equal(n,0);
  const d=new AbortController();assert.deepEqual(await invoke(setup([action({run(){d.abort();throw Error("secret")}})]),{signal:d.signal}),{status:"cancelled"});
});
function fixture(){
  function node(attrs={}){
    const handlers=new Map();
    return {attrs:{...attrs},hidden:false,disabled:false,open:false,value:"",textContent:"",isConnected:true,
      getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=String(v)},removeAttribute(k){delete this.attrs[k]},
      addEventListener(k,f){if(!handlers.has(k))handlers.set(k,new Set());handlers.get(k).add(f)},
      removeEventListener(k,f){handlers.get(k)?.delete(f)},
      emit(k,extra={}){const e={target:this,currentTarget:this,key:"",preventDefault(){},...extra};for(const f of handlers.get(k)||[])f(e)},
      focus(){owner.activeElement=this}};
  }
  const owner=node(),input=node(),status=node(),empty=node(),row=node(),trigger=node(),button=node({"data-gc-command":"files.refresh"}),dialog=node();
  owner.body=node();owner.activeElement=trigger;button.textContent="Résumé files";button.closest=()=>row;
  dialog.ownerDocument=owner;dialog.querySelector=s=>s==='input[type="search"]'?input:s==="[data-gc-command-status]"?status:s==="[data-gc-command-empty]"?empty:null;
  dialog.querySelectorAll=()=>[button];dialog.contains=n=>[input,button,row,status,empty,dialog].includes(n);
  dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.emit("close")};
  return {owner,input,status,trigger,button,dialog};
}
test("actual palette controller closes only when action completes and restores focus",async()=>{
  const f=fixture();let n=0;const r=setup([action({run(){n++}})]);
  const p=initCommandPalette(f.dialog,{trigger:f.trigger,shortcut:false,onSelect:createPaletteActionHandler(r)});
  f.trigger.emit("click");f.input.emit("keydown",{key:"Enter"});await flush();
  assert.equal(n,1);assert.equal(f.dialog.open,false);assert.equal(f.owner.activeElement,f.trigger);p.dispose();
});
test("actual palette rejects stale availability without claiming success",async()=>{
  const f=fixture();let state="enabled",n=0;const r=setup([action({run(){n++}})],()=>state);
  const p=initCommandPalette(f.dialog,{shortcut:false,onSelect:createPaletteActionHandler(r)});
  p.open();state="planned";f.button.emit("click");await flush();
  assert.equal(n,0);assert.equal(f.dialog.open,true);assert.match(f.status.textContent,/could not be completed/);p.dispose();
});
test("actual palette dismissal aborts registry operation; old completion cannot close reopened dialog",async()=>{
  const f=fixture();let finish,signal;const r=setup([action({run(c){signal=c.signal;return new Promise(resolve=>finish=resolve)}})]);
  const p=initCommandPalette(f.dialog,{shortcut:false,onSelect:createPaletteActionHandler(r)});
  p.open();f.button.emit("click");assert.equal(f.dialog.getAttribute("aria-busy"),"true");
  p.close();assert.equal(signal.aborted,true);p.open();assert.equal((await invoke(r,{surface:"toolbar"})).status,"busy");
  finish();await flush();assert.equal(f.dialog.open,true);assert.equal(f.dialog.getAttribute("aria-busy"),null);p.dispose();
});
test("actual palette stays open on shared toolbar duplicate or redacted execution failure",async()=>{
  const f=fixture();let finish;const r=setup([action({run(){return new Promise(resolve=>finish=resolve)}})]);
  const pending=invoke(r,{surface:"toolbar"});
  const p=initCommandPalette(f.dialog,{shortcut:false,onSelect:createPaletteActionHandler(r)});
  p.open();f.button.emit("click");await flush();assert.equal(f.dialog.open,true);assert.match(f.status.textContent,/could not be completed/);
  finish();await pending;p.dispose();
  await assert.rejects(createPaletteActionHandler(setup())({getAttribute:()=>"/private"},{signal:new AbortController().signal}),/^Error: Action could not be completed$/);
});

test("host-confirmed local cancellation releases registry busy state",async()=>{
 const r=setup([action({async run(){return "cancelled";}})]);
 assert.deepEqual(await invoke(r),{status:"cancelled"});
 assert.equal(r.list({surface:"toolbar"})[0].busy,false);
});
