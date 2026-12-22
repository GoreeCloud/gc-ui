import { test } from "node:test";
import assert from "node:assert/strict";
import { initActionMenu } from "../src/menu.js";

function node(attrs={}) {
  const listeners=new Map();
  return {
    attrs:{...attrs},disabled:false,hidden:false,style:{},offsetWidth:220,offsetHeight:140,focused:false,
    getAttribute(name){return this.attrs[name]??null},
    setAttribute(name,value){this.attrs[name]=String(value)},
    removeAttribute(name){delete this.attrs[name]},
    addEventListener(name,fn){const set=listeners.get(name)||new Set();set.add(fn);listeners.set(name,set)},
    removeEventListener(name,fn){listeners.get(name)?.delete(fn)},
    focus(){this.focused=true; if(this.ownerDocument)this.ownerDocument.activeElement=this},
    emit(type,params={}){const e={currentTarget:this,target:this,key:"",defaultPrevented:false,
      preventDefault(){this.defaultPrevented=true},...params};
      for(const fn of listeners.get(type)||[])fn(e);
      return e},
    closest(selector){return selector==='button[role="menuitem"]'?this:null}
  };
}
function fixture() {
  const view=node();view.innerWidth=390;view.innerHeight=760;
  const doc=node();doc.defaultView=view;doc.documentElement={clientWidth:390};doc.activeElement=null;
  const trigger=node();trigger.ownerDocument=doc;
  trigger.getBoundingClientRect=()=>({left:330,right:380,top:30,bottom:72});
  const menu=node({role:"menu",popover:"auto"});menu.ownerDocument=doc;menu.id="action-menu";
  const items=[node({role:"menuitem"}),node({role:"menuitem"}),node({role:"menuitem","aria-disabled":"true"})];
  for(const item of items)item.ownerDocument=doc;
  menu.querySelectorAll=()=>items;menu.querySelector=()=>null;
  let visible=false;
  menu.matches=selector=>selector===":popover-open"&&visible;
  menu.showPopover=()=>{visible=true;menu.emit("toggle")};
  menu.hidePopover=()=>{visible=false;menu.emit("toggle")};
  menu.contains=el=>items.includes(el)||el===menu;
  return {view,doc,trigger,menu,items,isOpen:()=>visible};
}
test("native menu opens, positions on screen and skips aria-disabled options",()=>{
  const f=fixture();let chosen="";
  const api=initActionMenu(f.trigger,f.menu,{onSelect:item=>{chosen=f.items.indexOf(item).toString()}});
  assert.equal(f.trigger.attrs["aria-haspopup"],"menu");
  assert.equal(f.trigger.attrs["aria-controls"],"action-menu");
  f.trigger.emit("keydown",{key:"ArrowUp"});
  assert.equal(f.isOpen(),true);
  assert.equal(f.items[1].focused,true);
  assert.equal(f.trigger.attrs["aria-expanded"],"true");
  assert.ok(parseFloat(f.menu.style.left)>=0);
  assert.ok(parseFloat(f.menu.style.left)+f.menu.offsetWidth<=390);
  const e=f.menu.emit("keydown",{target:f.items[1],key:"ArrowDown"});
  assert.equal(e.defaultPrevented,true);
  assert.equal(f.items[0].focused,true);
  f.menu.emit("click",{target:f.items[2]});
  assert.equal(chosen,"");
  f.menu.emit("click",{target:f.items[0]});
  assert.equal(chosen,"0");
  assert.equal(f.isOpen(),false);
  api.dispose();
  f.trigger.emit("click");
  assert.equal(f.isOpen(),false);
});
test("menu Home/End, Escape, outside close and explicit teardown",()=>{
  const f=fixture();
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  f.trigger.emit("click");assert.equal(f.isOpen(),true);
  f.menu.emit("keydown",{target:f.items[0],key:"End"});
  assert.equal(f.items[1].focused,true);
  f.menu.emit("keydown",{target:f.items[1],key:"Home"});
  assert.equal(f.items[0].focused,true);
  f.menu.emit("keydown",{target:f.items[0],key:"Escape"});
  assert.equal(f.isOpen(),false);
  assert.equal(f.trigger.focused,true);
  f.trigger.emit("click");
  f.doc.emit("scroll");
  assert.equal(f.isOpen(),false);
  api.open();
  assert.equal(f.isOpen(),true);
  api.dispose();
  assert.equal(f.isOpen(),false);
  assert.throws(()=>api.open(),/disposed/);
});
test("invalid popover, missing action and no options fail safely",()=>{
  const f=fixture();
  assert.throws(()=>initActionMenu(null,f.menu,{onSelect(){}}),TypeError);
  assert.throws(()=>initActionMenu(f.trigger,f.menu),/onSelect/);
  f.menu.attrs.popover="manual";
  assert.throws(()=>initActionMenu(f.trigger,f.menu,{onSelect(){}}),/popover/);
  f.menu.attrs.popover="auto";
  f.menu.querySelectorAll=()=>[];
  assert.throws(()=>initActionMenu(f.trigger,f.menu,{onSelect(){}}),/menuitem/);
});
test("async failure keeps action menu open with neutral feedback",async()=>{
  const f=fixture();
  const status={textContent:""};
  f.menu.querySelector=()=>status;
  const api=initActionMenu(f.trigger,f.menu,{onSelect:async()=>{throw Error("sensitive detail")}});
  api.open();
  f.menu.emit("click",{target:f.items[0]});
  for(let i=0;i<3;i++)await Promise.resolve();
  assert.equal(f.isOpen(),true);
  assert.match(status.textContent,/could not be completed/);
  assert.doesNotMatch(status.textContent,/sensitive/);
  api.dispose();
});


test("menu typeahead finds enabled choices and ignores modifier shortcuts",()=>{
  const f=fixture();
  f.items[0].textContent="Open";
  f.items[1].textContent="Save";
  f.items[2].textContent="Search";
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();
  const event=f.menu.emit("keydown",{target:f.items[0],key:"s"});
  assert.equal(event.defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.items[1]);
  const modified=f.menu.emit("keydown",{target:f.items[1],key:"o",ctrlKey:true});
  assert.equal(modified.defaultPrevented,false);
  assert.equal(f.doc.activeElement,f.items[1]);
  api.dispose();
});

test("typeahead cycles repeated letters, resets on reopen, and ignores composition",()=>{
  const f=fixture();
  f.items[0].textContent="Save";
  f.items[1].textContent="Search";
  f.items[2].textContent="Settings";
  f.items[2].attrs["aria-disabled"]="false";
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();
  f.menu.emit("keydown",{target:f.items[0],key:"s"});
  assert.equal(f.doc.activeElement,f.items[1]);
  f.menu.emit("keydown",{target:f.items[1],key:"s"});
  assert.equal(f.doc.activeElement,f.items[2]);
  const composing=f.menu.emit("keydown",{target:f.items[2],key:"s",isComposing:true});
  assert.equal(composing.defaultPrevented,false);
  assert.equal(f.doc.activeElement,f.items[2]);
  api.close();
  api.open();
  f.menu.emit("keydown",{target:f.items[0],key:"s"});
  assert.equal(f.doc.activeElement,f.items[1]);
  api.dispose();
});


test("late successful menu selection does not steal focus after external dismissal",async()=>{
  const f=fixture();
  let finish;
  const gate=new Promise(resolve=>{finish=resolve;});
  const api=initActionMenu(f.trigger,f.menu,{onSelect:()=>gate});
  const outside=node();outside.ownerDocument=f.doc;
  api.open();
  f.menu.emit("click",{target:f.items[0]});
  assert.equal(f.menu.getAttribute("aria-busy"),"true");
  f.menu.hidePopover();
  outside.focus();
  assert.equal(f.doc.activeElement,outside);
  finish();
  for(let i=0;i<7;i++)await Promise.resolve();
  assert.equal(f.isOpen(),false);
  assert.equal(f.doc.activeElement,outside,"Late action must not return focus to the trigger");
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  api.dispose();
});

test("late selection cannot dismiss a reopened menu session",async()=>{
  const f=fixture();let finish;
  const gate=new Promise(resolve=>{finish=resolve});
  const api=initActionMenu(f.trigger,f.menu,{onSelect:()=>gate});
  api.open();
  f.menu.emit("click",{target:f.items[0]});
  api.close(false);
  api.open();
  assert.equal(f.isOpen(),true);
  finish();
  for(let i=0;i<7;i++)await Promise.resolve();
  assert.equal(f.isOpen(),true,"First session must not close second session");
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  api.dispose();
});

test("late rejected selection never announces stale errors after dismissal or disposal",async()=>{
  for(const terminate of ["outside","dispose"]){
    const f=fixture();
    const status={textContent:""};
    f.menu.querySelector=()=>status;
    let reject;
    const gate=new Promise((_resolve,rej)=>{reject=rej});
    const api=initActionMenu(f.trigger,f.menu,{onSelect:()=>gate});
    api.open();
    f.menu.emit("click",{target:f.items[0]});
    if(terminate==="outside")f.menu.hidePopover();
    else api.dispose();
    reject(Error("private remote response"));
    for(let i=0;i<7;i++)await Promise.resolve();
    assert.equal(status.textContent,"");
    assert.equal(f.menu.getAttribute("aria-busy"),null);
    if(terminate==="outside")api.dispose();
  }
});

test("menu typeahead preserves native IME composition and resumes after commit",()=>{
  const f=fixture();
  f.items[0].textContent="Open";
  f.items[1].textContent="Save";
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();
  assert.equal(f.doc.activeElement,f.items[0]);
  f.menu.emit("compositionstart");
  for(const key of ["s","ArrowDown","Home","End","Escape"]){
    const event=f.menu.emit("keydown",{target:f.items[0],key,isComposing:false});
    assert.equal(event.defaultPrevented,false,"composition owns "+key);
    assert.equal(f.doc.activeElement,f.items[0]);
  }
  assert.equal(f.isOpen(),true);
  const legacy=f.menu.emit("keydown",{target:f.items[0],key:"s",keyCode:229});
  assert.equal(legacy.defaultPrevented,false);
  f.menu.emit("compositionend");
  const after=f.menu.emit("keydown",{target:f.items[0],key:"s"});
  assert.equal(after.defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.items[1]);
  api.dispose();
});

test("legacy IME process keys do not open trigger popover or move focus",()=>{
  const f=fixture();
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  for(const event of [
    {key:"ArrowDown",isComposing:true},
    {key:"ArrowDown",keyCode:229},
    {key:"Process"},
  ]){
    assert.equal(f.trigger.emit("keydown",event).defaultPrevented,false);
    assert.equal(f.isOpen(),false);
  }
  api.open();
  const process=f.menu.emit("keydown",{target:f.items[0],key:"Process"});
  assert.equal(process.defaultPrevented,false);
  api.dispose();
  f.menu.emit("compositionstart");
  f.menu.emit("compositionend");
  assert.equal(f.isOpen(),false);
});

test("native external dismissal clears stale composition before a new menu session",()=>{
  const f=fixture();
  f.items[0].textContent="Open";
  f.items[1].textContent="Save";
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();
  f.menu.emit("compositionstart");
  f.menu.hidePopover(); // Native light-dismiss can precede compositionend.
  api.open();
  const event=f.menu.emit("keydown",{target:f.items[0],key:"s"});
  assert.equal(event.defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.items[1]);
  api.dispose();
});

test("menu dismiss and reopen aborts previous action without blocking new session",async()=>{
  const f=fixture(),signals=[],resolvers=[];
  const api=initActionMenu(f.trigger,f.menu,{onSelect:(_item,{signal})=>{
    signals.push(signal);
    return new Promise(resolve=>resolvers.push(resolve));
  }});
  api.open();
  f.menu.emit("click",{target:f.items[0]});
  assert.equal(signals.length,1);
  assert.equal(signals[0].aborted,false);
  assert.equal(f.menu.getAttribute("aria-busy"),"true");
  f.menu.hidePopover(); // native outside click / Escape
  assert.equal(signals[0].aborted,true);
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  api.open();
  f.menu.emit("click",{target:f.items[1]});
  assert.equal(signals.length,2,"New session may run independently of old work");
  assert.equal(signals[1].aborted,false);
  assert.equal(f.menu.getAttribute("aria-busy"),"true");
  resolvers[0]();
  for(let i=0;i<6;i++)await Promise.resolve();
  assert.equal(f.isOpen(),true,"Old completion cannot dismiss the new session");
  assert.equal(f.menu.getAttribute("aria-busy"),"true","Old completion cannot clear new busy state");
  resolvers[1]();
  for(let i=0;i<6;i++)await Promise.resolve();
  assert.equal(f.isOpen(),false);
  assert.equal(signals[1].aborted,false,"Successful action cannot be misreported cancelled");
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  api.dispose();
});

test("menu explicit close, trigger toggle, scrolling and disposal cancel pending actions",()=>{
  for(const exit of ["explicit","toggle","scroll","dispose"]){
    const f=fixture(),signals=[];
    const api=initActionMenu(f.trigger,f.menu,{onSelect:(_item,{signal})=>{
      signals.push(signal);return new Promise(()=>{});
    }});
    api.open();f.menu.emit("click",{target:f.items[0]});
    assert.equal(signals.length,1);
    if(exit==="explicit")api.close(false);
    else if(exit==="toggle")f.trigger.emit("click");
    else if(exit==="scroll")f.doc.emit("scroll");
    else api.dispose();
    assert.equal(signals[0].aborted,true,exit+" should cancel");
    assert.equal(f.isOpen(),false);
    assert.equal(f.menu.getAttribute("aria-busy"),null);
    api.dispose();
  }
});

test("stale async menu rejection preserves newer session feedback and does not leak owner details",async()=>{
  const f=fixture(),status={textContent:""},rejects=[];
  f.menu.querySelector=()=>status;
  const api=initActionMenu(f.trigger,f.menu,{onSelect:()=>new Promise((_resolve,reject)=>{
    rejects.push(reject);
  })});
  api.open();f.menu.emit("click",{target:f.items[0]});
  api.close(false);
  api.open();f.menu.emit("click",{target:f.items[1]});
  rejects[0](Error("private owner response"));
  for(let i=0;i<7;i++)await Promise.resolve();
  assert.equal(f.isOpen(),true);
  assert.equal(f.menu.getAttribute("aria-busy"),"true");
  assert.equal(status.textContent,"");
  rejects[1](Error("second private owner response"));
  for(let i=0;i<7;i++)await Promise.resolve();
  assert.equal(status.textContent,"Action could not be completed. Try again.");
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  assert.equal(f.isOpen(),true);
  api.dispose();
});

test("successful synchronous menu selection keeps its signal un-aborted",()=>{
  const f=fixture(),signals=[];
  const api=initActionMenu(f.trigger,f.menu,{onSelect:(_item,{signal})=>{signals.push(signal)}});
  api.open();f.menu.emit("click",{target:f.items[0]});
  assert.equal(f.isOpen(),false);
  assert.equal(signals[0].aborted,false);
  api.dispose();
  assert.equal(signals[0].aborted,false);
});

test("native beforetoggle synchronously aborts pending work before delayed toggle notification",()=>{
  const f=fixture(),signals=[];
  const api=initActionMenu(f.trigger,f.menu,{onSelect:(_item,{signal})=>{
    signals.push(signal);return new Promise(()=>{});
  }});
  api.open();
  f.menu.emit("click",{target:f.items[0]});
  f.menu.emit("beforetoggle",{oldState:"open",newState:"closed"});
  assert.equal(signals[0].aborted,true);
  assert.equal(f.menu.getAttribute("aria-busy"),null);
  f.menu.hidePopover(); // toggle may arrive later in an actual browser
  api.open();
  assert.equal(f.isOpen(),true);
  api.dispose();
  f.menu.emit("beforetoggle",{newState:"closed"});
  assert.equal(f.isOpen(),false);
});

test("scrolling inside a long menu preserves it; scrolling outside dismisses",()=>{
  const f=fixture();
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();
  f.doc.emit("scroll",{target:f.menu});
  assert.equal(f.isOpen(),true);
  f.doc.emit("scroll",{target:f.items[0]});
  assert.equal(f.isOpen(),true);
  f.doc.emit("scroll",{target:f.doc});
  assert.equal(f.isOpen(),false);
  api.dispose();
});
test("context menu keyboard shortcuts open and RTL anchors to the leading edge",()=>{
  const f=fixture();
  f.view.getComputedStyle=()=>({direction:"rtl"});
  f.trigger.getBoundingClientRect=()=>({left:250,right:300,top:30,bottom:72});
  const api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  const context=f.trigger.emit("keydown",{key:"ContextMenu"});
  assert.equal(context.defaultPrevented,true);
  assert.equal(f.isOpen(),true);
  assert.equal(f.menu.style.left,"80px");
  assert.equal(f.doc.activeElement,f.items[0]);
  api.close();
  assert.equal(f.trigger.emit("keydown",{key:"F10"}).defaultPrevented,false);
  assert.equal(f.isOpen(),false);
  assert.equal(f.trigger.emit("keydown",{key:"F10",shiftKey:true}).defaultPrevented,true);
  assert.equal(f.isOpen(),true);
  api.dispose();
});

test("modified, prevented and composing trigger keys preserve native handling",()=>{
  const f=fixture(), api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  for(const extra of [{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true},{defaultPrevented:true}]){
    f.trigger.emit("keydown",{key:"ArrowDown",...extra});
    assert.equal(f.isOpen(),false);
  }
  f.trigger.emit("keydown",{key:"F10",shiftKey:true,ctrlKey:true});
  assert.equal(f.isOpen(),false);
  api.dispose();
});

test("pointer menu opens at the pointer, stays in view and resets on normal opening",()=>{
  const f=fixture(),api=initActionMenu(f.trigger,f.menu,{onSelect(){}});
  api.open();const normal=[f.menu.style.left,f.menu.style.top];api.close();
  api.openAt(18,25);assert.deepEqual([f.menu.style.left,f.menu.style.top],["18px","25px"]);
  f.doc.emit("scroll",{target:f.menu});assert.equal(f.isOpen(),true);
  api.openAt(900,900);assert.deepEqual([f.menu.style.left,f.menu.style.top],["162px","612px"]);
  api.close();api.open();assert.deepEqual([f.menu.style.left,f.menu.style.top],normal,"a normal opening uses the trigger again");
  for(const bad of [[NaN,0],[0,Infinity],["4",0]])assert.throws(()=>api.openAt(...bad),TypeError);
  api.dispose();assert.throws(()=>api.openAt(1,1),/disposed/);
});
