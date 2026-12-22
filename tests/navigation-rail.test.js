import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initNavigationRail } from "../src/navigation-rail.js";

function fixture({ tablet = false, collapsed } = {}) {
  const eventTarget = () => ({
    listeners:new Map(),
    addEventListener(name,fn){this.listeners.set(name,fn);},
    removeEventListener(name,fn){if(this.listeners.get(name)===fn)this.listeners.delete(name);},
    emit(name,event={}){const e={defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...event};this.listeners.get(name)?.(e);return e;}
  });
  const attr = (tagName) => ({
    ...eventTarget(),tagName,attrs:new Map(),title:"",hidden:false,
    getAttribute(name){return this.attrs.get(name)??null;},
    setAttribute(name,value){this.attrs.set(name,String(value));if(name==="title")this.title=String(value);},
    removeAttribute(name){this.attrs.delete(name);if(name==="title")this.title="";}
  });
  const win = eventTarget();
  win.location={origin:"https://example.test",pathname:"/lab/",search:"",hash:"#overview"};
  const media=eventTarget();media.matches=tablet;win.matchMedia=()=>media;
  const doc={defaultView:win,baseURI:"https://example.test/lab/"};
  const shell=attr("DIV"), rail=attr("ASIDE"), nav=attr("NAV"), toggle=attr("BUTTON");
  rail.ownerDocument=nav.ownerDocument=toggle.ownerDocument=doc;
  nav.id="rail-links";nav.setAttribute("aria-label","Sections");
  toggle.setAttribute("aria-controls","rail-links");
  const names=["Overview","Settings","Disabled"];
  const links=names.map((name,i)=>{
    const l=attr("A");
    l.label={textContent:name};
    l.getAttribute=(function(base){return function(key){if(key==="href")return "#"+name.toLowerCase();return base.call(this,key);};})(l.getAttribute);
    l.querySelector=()=>l.label;
    if(i===2)l.setAttribute("aria-disabled","true");
    return l;
  });
  rail.closest=selector=>selector===".gc-navigation-shell"?shell:null;
  rail.matches=()=>false;
  rail.querySelector=selector=>selector==="nav.gc-navigation-rail__links"?nav:toggle;
  nav.querySelectorAll=()=>links;
  const init=()=>initNavigationRail(rail,{collapsed});
  return {init,rail,shell,nav,toggle,links,win,doc,media};
}

test("tablet starts icon-only with readable links and descriptive expansion control",()=>{
  const f=fixture({tablet:true});const ctrl=f.init();
  assert.equal(ctrl.collapsed,true);
  assert.equal(f.rail.getAttribute("data-gc-collapsed"),"true");
  assert.equal(f.shell.getAttribute("data-gc-rail-collapsed"),"true");
  assert.equal(f.toggle.getAttribute("aria-expanded"),"false");
  assert.equal(f.toggle.getAttribute("aria-label"),"Expand navigation");
  assert.equal(f.links[0].getAttribute("title"),"Overview");
  assert.equal(f.links[0].getAttribute("aria-current"),"page");
  f.toggle.emit("click");
  assert.equal(ctrl.collapsed,false);
  assert.equal(f.toggle.getAttribute("aria-expanded"),"true");
  assert.equal(f.links[0].getAttribute("title"),null);
  f.media.matches=false;f.media.emit("change");
  assert.equal(ctrl.collapsed,false,"manual choice survives resizing");
  ctrl.dispose();assert.equal(f.rail.getAttribute("data-gc-collapsed"),null);
  assert.equal(f.toggle.getAttribute("aria-label"),null);
  assert.equal(f.win.listeners.size,0);
});

test("desktop starts expanded and navigation follows actual location",()=>{
  const f=fixture();const ctrl=f.init();
  assert.equal(ctrl.collapsed,false);
  f.win.location.hash="#settings";f.win.emit("hashchange");
  assert.equal(f.links[1].getAttribute("aria-current"),"page");
  assert.equal(f.links[0].getAttribute("aria-current"),null);
  f.win.location.hash="#disabled";f.win.emit("popstate");
  assert.equal(f.links[1].getAttribute("aria-current"),"page","disabled destination cannot become current");
  const click=f.nav.emit("click",{target:{closest:()=>f.links[2]}});
  assert.equal(click.defaultPrevented,true,"disabled route does not navigate");
  f.media.matches=true;f.media.emit("change");
  assert.equal(ctrl.collapsed,true,"untouched rail responds to tablet breakpoint");
  assert.equal(ctrl.setCollapsed(false),true);
  assert.throws(()=>ctrl.setCollapsed("false"),TypeError);
  ctrl.dispose();
});

test("preexisting destination title survives collapse and controller disposal",()=>{
  const f=fixture({collapsed:true});f.links[0].setAttribute("title","Custom heading");
  const c=f.init();assert.equal(f.links[0].getAttribute("title"),"Custom heading");
  c.setCollapsed(false);
  assert.equal(f.links[0].getAttribute("title"),"Custom heading");
  c.dispose();c.dispose();
});

test("rejects malformed or unlabeled navigation before listeners are installed",()=>{
  const f=fixture();f.nav.removeAttribute("aria-label");
  assert.throws(f.init,/accessible nav name/);
  assert.equal(f.win.listeners.size,0);
  const other=fixture({collapsed:"bad"});
  assert.throws(other.init,/boolean/);
  const empty=fixture();empty.links[0].label.textContent=" ";
  assert.throws(empty.init,/readable label/);
});

test("responsive rail CSS preserves phone bottom navigation and contrast rules",()=>{
  const css=readFileSync(new URL("../src/components.css",import.meta.url),"utf8");
  for(const key of ["gc-navigation-shell","gc-navigation-rail-size","data-gc-collapsed","prefers-reduced-motion:reduce","forced-colors:active"])assert.ok(css.includes(key),key);
  assert.match(css,/@media\(max-width:600px\)[\s\S]*?\.gc-navigation-rail \{ display:none; \}/);
  const lab=readFileSync(new URL("../lab/lab.css",import.meta.url),"utf8");
  assert.ok(lab.includes("#demo-bottom-nav { display:none; }"));
  assert.ok(lab.includes(".gc-lab-rail[data-gc-collapsed=\"true\"]"));
});


test("optional URL-truthful rail mode clears stale current state and recovers on known route",()=>{
  const f=fixture();
  f.win.location.hash="#not-a-destination";
  f.links[0].setAttribute("aria-current","page");
  f.links[2].setAttribute("aria-current","page"); // disabled markup is stale
  const ctrl=initNavigationRail(f.rail,{unknownRoute:"clear"});
  assert.ok(f.links.every(link=>link.getAttribute("aria-current")===null),
    "Unknown cold URL must not announce a stale active destination");
  f.win.location.hash="#settings";
  f.win.emit("hashchange");
  assert.equal(f.links[1].getAttribute("aria-current"),"page");
  assert.equal(f.links[0].getAttribute("aria-current"),null);
  f.win.location.hash="#disabled";
  f.win.emit("popstate");
  assert.ok(f.links.every(link=>link.getAttribute("aria-current")===null),
    "Disabled destination must not be announced as current");
  f.win.location.hash="#overview";
  ctrl.sync();
  assert.equal(f.links[0].getAttribute("aria-current"),"page");
  ctrl.dispose();
});

test("legacy rail selection survives unknown URL by default and invalid mode fails early",()=>{
  const f=fixture();
  f.win.location.hash="#not-registered";
  f.links[1].setAttribute("aria-current","page");
  const ctrl=f.init();
  assert.equal(f.links[1].getAttribute("aria-current"),"page");
  ctrl.dispose();

  const bad=fixture();
  assert.throws(()=>initNavigationRail(bad.rail,{unknownRoute:"trust-me"}),RangeError);
  assert.equal(bad.win.listeners.size,0);
});

test("rail keyboard traversal skips filtered and disabled links without changing route",()=>{
  const f=fixture(), c=f.init();
  for(const link of f.links){
    link.closest=selector=>selector==="a[href]"?link:null;
    link.focus=()=>{f.doc.activeElement=link;};
  }
  const key=(link,key,extra={})=>f.nav.emit("keydown",{target:link,key,...extra});
  assert.equal(key(f.links[0],"ArrowDown").defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.links[1]);
  assert.equal(key(f.links[1],"ArrowDown").defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.links[0]);
  assert.equal(key(f.links[0],"End").defaultPrevented,true);
  assert.equal(f.doc.activeElement,f.links[1]);
  f.links[1].hidden=true;
  key(f.links[0],"ArrowUp");
  assert.equal(f.doc.activeElement,f.links[0]);
  for(const extra of [{isComposing:true},{shiftKey:true},{ctrlKey:true},{defaultPrevented:true}]){
    const before=f.doc.activeElement;
    key(f.links[0],"End",extra);assert.equal(f.doc.activeElement,before);
  }
  assert.equal(f.links[0].getAttribute("aria-current"),"page");
  c.dispose();assert.equal(key(f.links[0],"End").defaultPrevented,false);
});
test("automatic collapse returns focus from hidden secondary content to toggle",()=>{
  const f=fixture(), c=f.init();
  const search={closest:selector=>selector===".gc-navigation-rail__secondary"?search:null};
  f.rail.contains=el=>el===search;
  f.toggle.focus=()=>{f.doc.activeElement=f.toggle;};
  f.doc.activeElement=search;
  f.media.matches=true;f.media.emit("change");
  assert.equal(c.collapsed,true);
  assert.equal(f.doc.activeElement,f.toggle);
  c.dispose();
});

test("opt-in embedded shell follows available width until manual selection and disconnects",()=>{
  const f=fixture();
  f.shell.setAttribute("data-gc-adapt-to-container","true");
  f.shell.clientWidth=820;
  let resize,observed,disconnected=false;
  f.win.ResizeObserver=class {
    constructor(callback){resize=callback;}
    observe(target){observed=target;}
    disconnect(){disconnected=true;}
  };
  const c=f.init();
  assert.equal(observed,f.shell);
  assert.equal(c.collapsed,true);
  f.shell.clientWidth=1280;resize();assert.equal(c.collapsed,false);
  f.shell.clientWidth=800;resize();assert.equal(c.collapsed,true);
  c.setCollapsed(false);
  f.shell.clientWidth=720;resize();assert.equal(c.collapsed,false);
  c.dispose();assert.equal(disconnected,true);
  resize();assert.equal(f.shell.getAttribute("data-gc-rail-collapsed"),null);
});
test("embedded width is opt-in, with zero-width and unavailable observer fallback",()=>{
  const f=fixture({tablet:true});
  f.shell.setAttribute("data-gc-adapt-to-container","true");
  f.shell.clientWidth=0;
  const c=f.init();assert.equal(c.collapsed,true);c.dispose();
  const g=fixture();
  g.shell.clientWidth=500;
  g.win.ResizeObserver=class { constructor(){throw Error("must not observe non-opt-in shells");} };
  const d=g.init();assert.equal(d.collapsed,false);d.dispose();
});
