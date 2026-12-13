import {test} from "node:test";
import assert from "node:assert/strict";
import {createFlow} from "../lab/flow.js";
function fixture(){
 const media=new EventTarget();media.matches=false;
 const doc=new EventTarget();doc.hidden=false;doc.activeElement=null;
 const style={transform:"none",display:"block",visibility:"visible",duration:"120ms",easing:"cubic-bezier(.2,.8,.2,1)",
 getPropertyValue(k){return k==="--gc-motion-fast"?this.duration:this.easing;}};
 doc.defaultView={matchMedia:()=>media,getComputedStyle:()=>style};
 const element=new EventTarget();Object.assign(element,{ownerDocument:doc,isConnected:true,hidden:false,contains:x=>x===element});
 const animations=[];
 element.animate=(frames,options)=>{
  let resolve,reject;const a={frames,options,cancelled:0,finished:new Promise((ok,no)=>{resolve=ok;reject=no}),finish:()=>resolve(),cancel(){this.cancelled++;reject(Error("cancelled"));}};
  animations.push(a);return a;
 };
 return {element,media,doc,style,animations,flow:createFlow(element)};
}
test("uses existing duration and easing, no persistent fill or opacity changes",()=>{
 const f=fixture();assert.equal(f.flow.reveal(),"started");
 assert.deepEqual(f.animations[0].options,{duration:120,easing:"cubic-bezier(.2,.8,.2,1)",fill:"none"});
 assert.deepEqual(f.animations[0].frames,[{transform:"translateY(4px)"},{transform:"translateY(0px)"}]);
 f.flow.dispose();
});
test("supersession cancels previous animation and old settlement cannot clear successor",async()=>{
 const f=fixture();f.flow.reveal();f.flow.reveal();await Promise.resolve();
 assert.equal(f.animations[0].cancelled,1);assert.equal(f.animations[1].cancelled,0);
 f.flow.cancel();assert.equal(f.animations[1].cancelled,1);
});
test("preference changes and document visibility cancel active effects",()=>{
 const f=fixture();f.flow.reveal();f.media.matches=true;f.media.dispatchEvent(new Event("change"));
 assert.equal(f.animations[0].cancelled,1);assert.equal(f.flow.reveal(),"skipped");
 f.media.matches=false;f.flow.reveal();f.doc.hidden=true;f.doc.dispatchEvent(new Event("visibilitychange"));
 assert.equal(f.animations[1].cancelled,1);assert.equal(f.flow.reveal(),"skipped");f.flow.dispose();
});
test("focused, hidden, detached or already transformed content never animates",()=>{
 const f=fixture();f.doc.activeElement=f.element;assert.equal(f.flow.reveal(),"skipped");
 f.doc.activeElement=null;f.element.hidden=true;assert.equal(f.flow.reveal(),"skipped");
 f.element.hidden=false;f.element.isConnected=false;assert.equal(f.flow.reveal(),"skipped");
 f.element.isConnected=true;f.style.transform="matrix(1,0,0,1,0,3)";assert.equal(f.flow.reveal(),"skipped");
 assert.equal(f.animations.length,0);
});
test("focus entry, disposal and repeat cleanup are safe",()=>{
 const f=fixture();f.flow.reveal();f.element.dispatchEvent(new Event("focusin"));assert.equal(f.animations[0].cancelled,1);
 f.flow.reveal();f.flow.dispose();f.flow.dispose();assert.equal(f.animations[1].cancelled,1);assert.equal(f.flow.reveal(),"skipped");
});
test("invalid tokens, unavailable animation and runtime failure fail to static presentation",()=>{
 const f=fixture();
 for(const duration of ["0ms","500ms","-1ms","NaN","auto"]){f.style.duration=duration;assert.equal(f.flow.reveal(),"skipped");}
 f.style.duration="120ms";f.style.easing="linear";assert.equal(f.flow.reveal(),"skipped");
 f.style.easing="cubic-bezier(.2,.8,.2,1)";f.element.animate=()=>{throw Error("unsupported");};assert.equal(f.flow.reveal(),"skipped");
 f.element.animate=undefined;assert.equal(f.flow.reveal(),"skipped");assert.equal(f.animations.length,0);
});
