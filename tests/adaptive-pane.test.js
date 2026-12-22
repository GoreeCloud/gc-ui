import test from "node:test";
import assert from "node:assert/strict";
import {initAdaptivePane} from "../lab/adaptive-pane.js";
function fixture(compact=true){
 class HTMLElement{}
 const doc={activeElement:null,defaultView:{HTMLElement}};
 function element(parent=null){
  const listeners=new Map();
  const e=Object.assign(new HTMLElement(),{ownerDocument:doc,parent,hidden:false,isConnected:true,
   getAttribute(k){return k==="hidden"&&this.hidden?"":null},
   setAttribute(k){if(k==="hidden")this.hidden=true},
   removeAttribute(k){if(k==="hidden")this.hidden=false},
   closest(){for(let n=this;n;n=n.parent)if(n.hidden)return n;return null},
   getClientRects(){return this.closest()?[]:[{}]},
   contains(other){for(let n=other;n;n=n.parent)if(n===this)return true;return false},
   focus(){doc.activeElement=this},
   querySelector(){return this.overlay??null},
   addEventListener(k,f){if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k).add(f)},
   removeEventListener(k,f){listeners.get(k)?.delete(f)},
   emit(k,event={}){for(const f of listeners.get(k)??[])f(event)},
   count(){return [...listeners.values()].reduce((n,s)=>n+s.size,0)}
  });return e
 }
 const primary=element(),detail=element(),back=element(detail),heading=element(detail),row=element(primary),field=element(detail),media=element();
 media.matches=compact;media.resize=value=>{media.matches=value;media.emit("change")};
 back.hidden=true;row.focus();
 let hides=0;
 const options={primary,detail,back,heading,media,returnTarget:()=>row,fallback:row,beforeHideDetail:()=>hides++};
 return {doc,primary,detail,back,heading,row,field,media,options,hides:()=>hides};
}
test("adaptive pane lifecycle is exclusive, focus-safe and idempotent",()=>{
 const f=fixture();const p=initAdaptivePane(f.options);
 assert.equal(f.detail.hidden,true);assert.equal(p.showDetail(),false);
 p.setAvailable(true);assert.equal(p.showDetail(),true);
 assert.equal(f.primary.hidden,true);assert.equal(f.doc.activeElement,f.heading);
 f.field.focus();f.media.resize(false);assert.equal(f.primary.hidden,false);assert.equal(f.doc.activeElement,f.field);
 f.media.resize(true);assert.equal(f.primary.hidden,true);
 f.back.emit("click");assert.equal(f.detail.hidden,true);assert.equal(f.doc.activeElement,f.row);
 p.showDetail();p.setAvailable(false);assert.equal(f.doc.activeElement,f.row);assert.equal(f.detail.hidden,true);
 assert.throws(()=>initAdaptivePane(f.options),/already has an owner/);
 p.destroy();p.destroy();assert.equal(f.detail.hidden,false);assert.equal(f.back.hidden,true);
 assert.equal(f.media.count()+f.detail.count()+f.back.count(),0);
 assert.equal(p.showDetail(),false);p.setAvailable(true);assert.equal(f.detail.hidden,false);
 initAdaptivePane(f.options).destroy();
});
test("adaptive pane ignores modified/composing Escape and active nested overlays",()=>{
 const f=fixture();const p=initAdaptivePane(f.options);p.setAvailable(true);p.showDetail();
 for(const extra of [{isComposing:true},{shiftKey:true},{defaultPrevented:true}]){
  f.detail.emit("keydown",{key:"Escape",...extra,preventDefault(){assert.fail("unexpected cancellation")}});
  assert.equal(f.primary.hidden,true);
 }
 f.detail.overlay={};f.detail.emit("keydown",{key:"Escape",preventDefault(){assert.fail("nested overlay escape")}});
 assert.equal(f.primary.hidden,true);f.detail.overlay=null;
 let handled=false;f.detail.emit("keydown",{key:"Escape",preventDefault(){handled=true}});
 assert.equal(handled,true);assert.equal(f.doc.activeElement,f.row);p.destroy();
});
test("invalid initialization and throwing teardown hooks cannot leave owned panes or listeners",()=>{
 const f=fixture();assert.throws(()=>initAdaptivePane({...f.options,heading:f.back}),TypeError);
 assert.throws(()=>initAdaptivePane({...f.options,media:{matches:true}}),TypeError);
 assert.throws(()=>initAdaptivePane({...f.options,beforeHideDetail(){throw Error("hook")}}),/hook/);
 assert.equal(f.media.count()+f.detail.count()+f.back.count(),0);assert.equal(f.detail.hidden,false);
 const p=initAdaptivePane({...f.options,beforeHideDetail(){if(f.detail.hidden)throw Error("teardown")}});
 assert.throws(()=>p.destroy(),/teardown/);assert.equal(f.detail.hidden,false);assert.equal(f.media.count(),0);
 initAdaptivePane(f.options).destroy();
});
