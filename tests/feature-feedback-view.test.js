import test from "node:test";
import assert from "node:assert/strict";
import {createSupportDraftView} from "../src/support-draft.js";
class Element{
 constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.children=[];this.attributes=new Map();this.listeners=new Map();this.style={};this.textContent="";this.value="";this.hidden=false;}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(k,v){this.attributes.set(k,String(v));}
 getAttribute(k){return this.attributes.get(k)??null;}
 removeAttribute(k){this.attributes.delete(k);}
 addEventListener(k,f){this.listeners.set(k,f);}
 removeEventListener(k,f){if(this.listeners.get(k)===f)this.listeners.delete(k);}
 fire(k,event={}){this.listeners.get(k)?.(event);}
 focus(){this.doc.activeElement=this;}
 remove(){this.removed=true;}
}
const all=n=>[n,...n.children.flatMap(all)];
const kinds=[["feature-request","Feature request","Review feature request"],["feedback","Application feedback","Review feedback"]];
function setup(kind){
 const doc={createElement(tag){return new Element(tag,this);}};
 const view=createSupportDraftView(doc,kind),nodes=()=>all(view.element),byText=t=>nodes().find(n=>n.textContent===t);
 const fields=nodes().filter(n=>["INPUT","TEXTAREA"].includes(n.tagName)),preview=nodes().find(n=>n.tagName==="DL");
 const enter=(i,v)=>{fields[i].value=v;fields[i].fire("input");};
 return {doc,view,nodes,byText,fields,preview,enter};
}
for(const [kind,title,action] of kinds){
 test(kind+" minimal accessible fields and no submission or diagnostics",()=>{
 const f=setup(kind);assert.equal(f.view.element.getAttribute("aria-label"),title);assert.equal(f.fields.length,2);assert.deepEqual(f.fields.map(n=>n.maxLength),[160,8000]);assert.ok(f.fields.every(n=>n.required));assert.equal(f.nodes().filter(n=>n.tagName==="LABEL").length,2);
 assert.ok(!f.nodes().some(n=>["SELECT","FIELDSET","A","FORM"].includes(n.tagName)));assert.ok(f.nodes().filter(n=>n.tagName==="BUTTON").every(n=>n.type==="button"));assert.ok(f.byText("Destination: none. Nothing has been sent."));
 f.byText(action).fire("click");assert.equal(f.doc.activeElement,f.fields[0]);assert.equal(f.fields[0].getAttribute("aria-invalid"),"true");
 });
 test(kind+" preview literal text, edits revoke preview, discard and disposal",()=>{
 const f=setup(kind);f.enter(0,"Synthetic");f.enter(1,"<img src=x onerror=alert(1)>");f.byText(action).fire("click");assert.equal(f.preview.children.length,4);assert.equal(f.preview.children[3].textContent,"<img src=x onerror=alert(1)>");assert.equal(f.doc.activeElement.textContent,"Local "+title.toLowerCase()+" preview");
 f.enter(1,"Changed");assert.equal(f.preview.children.length,0);f.byText(action).fire("click");f.byText("Back to editing").fire("click");assert.equal(f.fields[1].value,"Changed");
 f.byText("Discard draft").fire("click");f.byText("Keep draft").fire("click");assert.equal(f.fields[0].value,"Synthetic");f.byText("Discard draft").fire("click");f.byText("Confirm discard").fire("click");assert.ok(f.fields.every(n=>n.value===""));f.enter(0,"Private synthetic");f.view.dispose();f.view.dispose();assert.ok(f.view.element.removed);assert.ok(f.fields.every(n=>n.value===""));assert.ok(f.nodes().every(n=>n.listeners.size===0));
 });
}
test("unsupported view kind rejected",()=>assert.throws(()=>setup("security-report")));
