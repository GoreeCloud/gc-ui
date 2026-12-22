import test from "node:test";
import assert from "node:assert/strict";
import {createGroupedSettings} from "../lab/grouped-settings.js";
class Element{
  constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.nodeType=1;this.parentNode=null;this.children=[];this.attrs={};this.listeners=new Map();this.style={};this.value="";this.textContent="";}
  append(...items){for(const n of items){n.remove();n.parentNode=this;this.children.push(n);}}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,f){this.listeners.set(k,f);}
  removeEventListener(k,f){if(this.listeners.get(k)===f)this.listeners.delete(k);}
  fire(k,e={}){this.listeners.get(k)?.(e);}
  contains(n){return this===n||this.children.some(c=>c.contains(n));}
  focus(){this.ownerDocument.activeElement=this;}
}
const all=n=>[n,...n.children.flatMap(all)];
function fixture(){
  const doc={activeElement:null,createElement(tag){return new Element(tag,this);},getElementById(){return null;}};
  const panels=["Appearance","Privacy","Support"].map(s=>{const p=doc.createElement("div");p.textContent=s+" panel";return p;});
  const groups=[{id:"personal",label:"Personalization",entries:[{id:"appearance",label:"Appearance",keywords:"theme dark",panel:panels[0]}]},{id:"assistance",label:"Assistance",entries:[{id:"privacy",label:"Privacy",keywords:"consent",panel:panels[1]},{id:"support",label:"Support",keywords:"bug report",panel:panels[2]}]}];
  const view=createGroupedSettings(doc,{groups,prefix:"app"});
  const nodes=()=>all(view.element),input=nodes().find(n=>n.tag==="input"),status=nodes().find(n=>n.attrs.role==="status");
  const search=value=>{input.value=value;input.fire("input");};
  return {doc,panels,groups,view,nodes,input,status,search};
}
test("real panels mounted with native labels and status",()=>{const f=fixture();assert.equal(f.view.element.attrs["aria-label"],"Settings");assert.equal(f.input.type,"search");assert.equal(f.status.textContent,"3 of 3 settings shown.");for(const p of f.panels)assert.ok(f.nodes().includes(p));});
test("search uses group, label and existing command aliases",()=>{const f=fixture();f.search("BUG REPORT");assert.equal(f.status.textContent,"1 of 3 settings shown.");assert.equal(f.panels[0].parentNode.hidden,true);assert.equal(f.panels[2].parentNode.hidden,false);f.search("Assistance");assert.equal(f.status.textContent,"2 of 3 settings shown.");});
test("empty result and reset preserve actual panel state",()=>{const f=fixture();f.panels[1].value="unsaved";f.search("missing");assert.equal(f.status.textContent,"No matching settings.");f.search("");assert.equal(f.panels[1].value,"unsaved");assert.ok(f.panels.every(p=>!p.parentNode.hidden));});
test("focus returns to search before active panel is hidden",()=>{const f=fixture();f.panels[1].focus();f.search("appearance");assert.equal(f.doc.activeElement,f.input);assert.equal(f.panels[1].parentNode.style.display,"none");});
test("duplicate IDs and reused panel rejected without moving any nodes",()=>{const f=fixture();f.view.dispose();f.groups[1].entries[0].id="appearance";assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));assert.ok(f.panels.every(p=>p.parentNode===null));f.groups[1].entries[0].id="privacy";f.groups[1].entries[0].panel=f.panels[0];assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));});
test("attached, cross-document and existing IDs rejected",()=>{const f=fixture();f.view.dispose();f.doc.getElementById=()=>({});assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));f.doc.getElementById=()=>null;const p=f.doc.createElement("div");p.append(f.panels[0]);assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));f.panels[0].remove();f.panels[0].ownerDocument={};assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));});
test("search Enter cannot submit and dispose preserves panels for remount",()=>{const f=fixture();let prevented=false;f.input.fire("keydown",{key:"Enter",preventDefault(){prevented=true;}});assert.ok(prevented);f.view.dispose();f.view.dispose();assert.equal(f.input.listeners.size,0);assert.ok(f.panels.every(p=>p.parentNode===null));assert.ok(createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}).element);});
test("literal labels and invalid control characters",()=>{const f=fixture();f.view.dispose();f.groups[0].label="<img>";const v=createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"});assert.ok(all(v.element).some(n=>n.textContent==="<img>"));v.dispose();f.groups[0].label="bad\u202e";assert.throws(()=>createGroupedSettings(f.doc,{groups:f.groups,prefix:"app"}));});
