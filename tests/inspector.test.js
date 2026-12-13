import {test} from "node:test";
import assert from "node:assert/strict";
import {inspectSample,initInspector} from "../lab/inspector.js";
test("projects only literal local properties, never document contents",()=>{
 const data=inspectSample({name:"<b>Literal</b>",kind:"Sample",body:"one\r\ntwo\nthree",favorite:true});
 assert.deepEqual(data,{name:"<b>Literal</b>",kind:"Sample",lines:3,favorite:true});
 assert.ok(Object.isFrozen(data));assert.equal(inspectSample(null),null);
 assert.equal(inspectSample({name:"Empty",kind:"Sample",body:"",favorite:false}).lines,0);
});
test("rejects invalid metadata",()=>{
 for(const sample of [undefined,{}, {name:"x",kind:"",body:"x",favorite:true},{name:"x",kind:"x",body:1,favorite:true},{name:"x",kind:"x",body:"x",favorite:"yes"}])
  assert.throws(()=>inspectSample(sample),TypeError);
});
test("disclosure, empty state, focus recovery, and disposal",()=>{
 const doc={activeElement:null};
 function el(){
  const e=new EventTarget();
  Object.assign(e,{ownerDocument:doc,hidden:false,textContent:"",attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){doc.activeElement=this;}});
  return e;
 }
 const trigger=el(),panel=el(),close=el(),empty=el(),properties=el(),fields={name:el(),kind:el(),lines:el(),favorite:el()};
 panel.contains=node=>node===close;
 const api=initInspector({trigger,panel,close,empty,properties,fields});
 assert.equal(panel.hidden,true);
 trigger.dispatchEvent(new Event("click"));assert.equal(panel.hidden,false);assert.equal(trigger.attrs["aria-expanded"],"true");
 api.update({name:"File",kind:"Sample",body:"one",favorite:false});
 assert.equal(fields.name.textContent,"File");assert.equal(fields.favorite.textContent,"No");assert.equal(properties.hidden,false);
 api.update(null);assert.equal(fields.name.textContent,"");assert.equal(properties.hidden,true);assert.equal(empty.hidden,false);
 close.focus();close.dispatchEvent(new Event("click"));assert.equal(doc.activeElement,trigger);assert.equal(panel.hidden,true);
 api.dispose();trigger.dispatchEvent(new Event("click"));assert.equal(panel.hidden,true);
 api.update({name:"File",kind:"Sample",body:"one",favorite:true});assert.equal(fields.name.textContent,"");
});
