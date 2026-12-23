import {test} from "node:test";
import assert from "node:assert/strict";
import {createActionRegistry} from "../lab/action-registry.js";
import {createActionSurfaceAdapter,bindActionShortcuts} from "../lab/action-surfaces.js";
const next=()=>new Promise(resolve=>setImmediate(resolve));
function registry(run=()=>{},availability=()=>"enabled"){
 return createActionRegistry({actions:[{id:"review.mark",label:"Mark reviewed",surfaces:["toolbar","menu","palette","shortcut"],run}],availability});
}
test("shared adapter projects explicit states and redacts absent actions",()=>{
 let state="enabled";const adapter=createActionSurfaceAdapter(registry(()=>{},()=>state));
 const button={hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v}},label={},detail={};
 const control={id:"review.mark",button,label,detail};
 const project=()=>adapter.project("toolbar",[control],{stateText:{enabled:"Ready",planned:"Planned"}});
 project();assert.equal(label.textContent,"Mark reviewed");assert.equal(button.attrs["aria-disabled"],"false");assert.equal(detail.textContent,"Ready");
 state="planned";project();assert.equal(button.attrs["aria-disabled"],"true");assert.equal(detail.textContent,"Planned");
 state="hidden";project();assert.equal(button.hidden,true);assert.equal(label.textContent,"");assert.equal(detail.textContent,"");
 state="enabled";project();assert.equal(button.hidden,false);
});
test("shared adapter updates presentation on start and settlement without masking outcome",async()=>{
 let finish,changes=0;const r=registry(()=>new Promise(resolve=>finish=resolve));
 const adapter=createActionSurfaceAdapter(r,{onChange(){changes++;throw Error("presentation fault")}});
 const p=adapter.invoke("review.mark",{surface:"toolbar"});
 assert.equal(changes,1);assert.equal(r.list({surface:"menu"})[0].busy,true);
 const handler=adapter.handler("menu","data-aw-action");
 await assert.rejects(handler({getAttribute:()=>"review.mark"},{signal:new AbortController().signal}),/could not be completed/);
 finish();assert.deepEqual(await p,{status:"completed"});assert.equal(changes,4);
});
test("surface handler fails closed on invalid and unavailable bindings",async()=>{
 const adapter=createActionSurfaceAdapter(registry());
 assert.throws(()=>adapter.handler("menu","onclick"),TypeError);
 assert.deepEqual(await adapter.invoke("../private",{surface:"toolbar"}),{status:"unavailable"});
 await assert.rejects(adapter.handler("palette","data-gc-command")({getAttribute:()=>null}),/could not be completed/);
});
function keyFixture(){
 const listeners=new Map();const target={matches:()=>false};
 const root={contains:t=>t===target,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
 function send(extra={}){
  const event={target,key:"Enter",ctrlKey:true,metaKey:false,shiftKey:true,altKey:false,defaultPrevented:false,
   composedPath(){return [this.target,root]},preventDefault(){this.defaultPrevented=true},...extra};
  listeners.get("keydown")?.(event);return event;
 }
 return {root,target,send};
}
test("shortcut accepts exact Control or Meta chord, suppresses repeat and reserved input",async()=>{
 const f=keyFixture();let n=0,enabled=true;
 const adapter=createActionSurfaceAdapter(registry(()=>{n++}));
 const controller=bindActionShortcuts(f.root,adapter,{bindings:[{id:"review.mark",key:"Enter",shift:true}],isActive:()=>enabled});
 assert.equal(f.send().defaultPrevented,true);await next();
 assert.equal(f.send({ctrlKey:false,metaKey:true}).defaultPrevented,true);await next();
 for(const extra of [{repeat:true},{isComposing:true},{keyCode:229},{altKey:true},{ctrlKey:true,metaKey:true},{shiftKey:false},{defaultPrevented:true},{getModifierState:()=>true},{target:{isContentEditable:true}},{target:{matches:()=>true}},{composedPath:()=>[],target:{}}]){
  f.send(extra);await next();
 }
 enabled=false;f.send();await next();assert.equal(n,2);
 controller.dispose();f.send();await next();assert.equal(n,2);
});
test("duplicate chords rejected; dispose aborts pending shortcut and suppresses late feedback",async()=>{
 const f=keyFixture();let finish,signal,outcomes=0;
 const adapter=createActionSurfaceAdapter(registry(c=>{signal=c.signal;return new Promise(resolve=>finish=resolve)}));
 const binding={id:"review.mark",key:"Enter",shift:true};
 assert.throws(()=>bindActionShortcuts(f.root,adapter,{bindings:[binding,binding]}),/Duplicate/);
 const controller=bindActionShortcuts(f.root,adapter,{bindings:[binding],onOutcome(){outcomes++}});
 f.send();assert.ok(signal);controller.dispose();assert.equal(signal.aborted,true);
 finish();await next();assert.equal(outcomes,0);
});
test("unavailable shortcut reports truthful result and never invokes host",async()=>{
 const f=keyFixture();let n=0,outcome;
 const adapter=createActionSurfaceAdapter(registry(()=>{n++},()=>"disabled"));
 const controller=bindActionShortcuts(f.root,adapter,{bindings:[{id:"review.mark",key:"Enter",shift:true}],onOutcome(o){outcome=o}});
 f.send();await next();assert.equal(n,0);assert.equal(outcome.status,"disabled");controller.dispose();
});

test("palette projection removes absent commands from native controller discovery",()=>{
 let state="hidden";const adapter=createActionSurfaceAdapter(registry(()=>{},()=>state));
 const row={hidden:false},button={hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},closest(){return row}},label={},detail={};
 const project=()=>adapter.project("palette",[{id:"review.mark",button,label,detail}],{stateText:{enabled:"Ready"}});
 project();assert.equal(row.hidden,true);assert.equal(button.attrs["data-gc-command"],undefined);
 state="enabled";project();assert.equal(button.attrs["data-gc-command"],"review.mark");assert.equal(button.hidden,false);
 // The host calls palette.refresh() to restore its query-dependent row visibility.
});
test("reserved palette shortcut and unsafe active-state provider fail closed",async()=>{
 const f=keyFixture();let n=0;const adapter=createActionSurfaceAdapter(registry(()=>n++));
 assert.throws(()=>bindActionShortcuts(f.root,adapter,{bindings:[{id:"review.mark",key:"K"}]}),/reserved/);
 const c=bindActionShortcuts(f.root,adapter,{bindings:[{id:"review.mark",key:"Enter",shift:true}],isActive(){throw Error("host fault")}});
 assert.equal(f.send().defaultPrevented,false);await next();assert.equal(n,0);c.dispose();
});
