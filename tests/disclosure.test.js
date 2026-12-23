import {test} from "node:test";
import assert from "node:assert/strict";
import {initDisclosure} from "../lab/disclosure.js";
function fixture(doc={activeElement:null}){
 function el(){
  const e=new EventTarget();
  Object.assign(e,{ownerDocument:doc,hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){doc.activeElement=this;}});
  return e;
 }
 const trigger=el(),panel=el(),close=el(),child=el(),outside=el(),changes=[];
 panel.contains=node=>node===close||node===child;
 const api=initDisclosure({trigger,panel,close,onChange:open=>changes.push(open)});
 return {doc,trigger,panel,close,child,outside,api,changes};
}
function escape(panel,{composing=false,prevented=false}={}){
 const event=new Event("keydown",{cancelable:true,bubbles:true});
 Object.defineProperties(event,{key:{value:"Escape"},isComposing:{value:composing}});
 if(prevented)event.preventDefault();
 panel.dispatchEvent(event);
 return event;
}
test("default closed, independent disclosures and synchronized state",()=>{
 const a=fixture(),b=fixture(a.doc);
 assert.equal(a.panel.hidden,true);assert.equal(a.trigger.attrs["aria-expanded"],"false");
 a.trigger.focus();a.trigger.dispatchEvent(new Event("click"));
 assert.equal(a.panel.hidden,false);assert.equal(a.doc.activeElement,a.trigger);
 assert.equal(b.panel.hidden,true);
 b.trigger.dispatchEvent(new Event("click"));a.api.setOpen(false);
 assert.equal(b.panel.hidden,false);assert.deepEqual(a.changes,[false,true,false]);
});
test("Escape is scoped and respects IME and previously handled events",()=>{
 const f=fixture();
 assert.equal(escape(f.panel).defaultPrevented,false);
 f.api.setOpen(true);f.child.focus();
 assert.equal(escape(f.panel,{composing:true}).defaultPrevented,false);
 escape(f.panel,{prevented:true});assert.equal(f.panel.hidden,false);
 assert.equal(escape(f.panel).defaultPrevented,true);
 assert.equal(f.panel.hidden,true);assert.equal(f.doc.activeElement,f.trigger);
});
test("programmatic close does not steal unrelated focus; explicit close recovers focus",()=>{
 const f=fixture();f.api.setOpen(true);f.outside.focus();f.api.setOpen(false);
 assert.equal(f.doc.activeElement,f.outside);
 f.api.setOpen(true);f.child.focus();f.api.setOpen(false);assert.equal(f.doc.activeElement,f.trigger);
 f.api.setOpen(true);f.close.dispatchEvent(new Event("click"));assert.equal(f.panel.hidden,true);
 assert.equal(f.doc.activeElement,f.trigger);
});
test("disposal is idempotent and detaches every handler",()=>{
 const f=fixture();f.api.setOpen(true);f.child.focus();f.api.dispose();
 assert.equal(f.doc.activeElement,f.trigger);assert.equal(f.panel.hidden,true);
 const count=f.changes.length;f.api.dispose();
 f.trigger.dispatchEvent(new Event("click"));f.close.dispatchEvent(new Event("click"));
 assert.equal(escape(f.panel).defaultPrevented,false);
 assert.equal(f.api.setOpen(true),false);assert.equal(f.changes.length,count);
});
