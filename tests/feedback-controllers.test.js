import {test} from "node:test";
import assert from "node:assert/strict";
import {anchoredPopoverPosition, initScrollPosition, initAnchoredPopover} from "../src/feedback.js";
test("positioning flips above, clamps edges and respects RTL inline end",()=>{
  const viewport={width:320,height:400}, popup={width:100,height:100};
  assert.deepEqual(anchoredPopoverPosition({left:270,right:310,top:350,bottom:380},popup,viewport),{left:210,top:242});
  assert.deepEqual(anchoredPopoverPosition({left:30,right:70,top:10,bottom:30},popup,viewport,{direction:"rtl"}),{left:30,top:38});
  assert.deepEqual(anchoredPopoverPosition({left:0,right:20,top:0,bottom:20},{width:400,height:500},viewport),{left:0,top:0});
  assert.throws(()=>anchoredPopoverPosition({left:NaN,right:1,top:1,bottom:2},popup,viewport));
});
function fixture(){
  const view=new EventTarget();
  const observers=[];
  view.ResizeObserver=class{constructor(callback){this.callback=callback;this.targets=[];observers.push(this);}observe(target){this.targets.push(target);}disconnect(){this.disconnected=true;}};
  Object.assign(view,{innerWidth:320,innerHeight:400,getComputedStyle:()=>({direction:"ltr"})});
  const doc={defaultView:view};
  const region=Object.assign(new EventTarget(),{ownerDocument:doc,children:[{}],scrollTop:0,scrollHeight:200,clientHeight:100});
  const trigger=Object.assign(new EventTarget(),{ownerDocument:doc,getAttribute:()=> "popup",getBoundingClientRect:()=>({left:270,right:310,top:350,bottom:380})});
  const popup=Object.assign(new EventTarget(),{ownerDocument:doc,id:"popup",style:{left:"1px",top:"2px"},offsetWidth:100,offsetHeight:100,open:false,matches(){return this.open;},getAttribute:()=> "auto",contains:()=>false});
  return {view,region,trigger,popup,observers};
}
test("scroll observer deduplicates reports and disposes listeners and observers",()=>{
  const {view,region,observers}=fixture(), values=[];
  const controller=initScrollPosition(region,{onChange:v=>values.push(v)});
  region.scrollTop=50;region.dispatchEvent(new Event("scroll"));controller.refresh();
  assert.deepEqual(values,[0,50]);
  controller.dispose();controller.dispose();region.scrollTop=100;
  region.dispatchEvent(new Event("scroll"));view.dispatchEvent(new Event("resize"));controller.refresh();
  assert.deepEqual(values,[0,50]);assert.equal(observers[0].disconnected,true);
});
test("native popover position lifecycle preserves caller visibility and restores styles",()=>{
  const {view,trigger,popup,observers}=fixture();
  const controller=initAnchoredPopover(trigger,popup);
  assert.equal(popup.style.left,"1px");
  popup.open=true;popup.dispatchEvent(new Event("toggle"));
  assert.deepEqual(popup.style,{left:"210px",top:"242px"});
  view.dispatchEvent(new Event("scroll"));
  controller.dispose();controller.dispose();controller.refresh();
  assert.deepEqual(popup.style,{left:"1px",top:"2px"});
  assert.equal(popup.open,true);assert.equal(observers[0].disconnected,true);
});
test("setup failure rolls back scroll observation",()=>{
  const {region,observers}=fixture();
  assert.throws(()=>initScrollPosition(region,{onChange(){throw Error("callback failure");}}),/callback failure/);
  assert.equal(observers[0].disconnected,true);
});
test("horizontal observation normalizes RTL scroll origin and overscroll",()=>{
  const {view,region}=fixture(), values=[];
  Object.assign(region,{scrollLeft:0,scrollWidth:500,clientWidth:100});
  view.getComputedStyle=()=>({direction:"rtl"});
  const controller=initScrollPosition(region,{axis:"horizontal",onChange:v=>values.push(v)});
  region.scrollLeft=-200;controller.refresh();
  region.scrollLeft=-500;controller.refresh();
  assert.deepEqual(values,[0,50,100]);
  controller.dispose();
  assert.throws(()=>initScrollPosition(region,{axis:"diagonal",onChange(){}}));
});
