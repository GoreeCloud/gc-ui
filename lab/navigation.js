import { defineCustomElements } from "../src/index.js";
import { initBottomNavigation } from "../src/bottom-nav.js";
import { initNavigationRail } from "../src/navigation-rail.js";
defineCustomElements();
const params = new URLSearchParams(location.search);
const patterns = ["top","segmented","inline","stacked","path","rail","viewport","window"];
const pattern = patterns.includes(params.get("pattern")) ? params.get("pattern") : "top";
const theme = params.get("theme") === "dark" ? "dark" : "light";
document.documentElement.dataset.gcTheme = theme;
document.querySelector("#pattern").value = pattern;
document.querySelector("#theme").value = theme;
const routes = [
  ["files","folder","Files","Browse local sample folders.",["Projects","Documents","Archive"]],
  ["recent","clock","Recent","Recently opened sample items.",["Design notes","Release checklist","Navigation specification"]],
  ["shared","users","Shared","Sample shared workspace.",["Design team","Engineering","Review group"]],
  ["settings","settings","Settings","Sample application preferences.",["Appearance","Navigation","Accessibility"]]
];
const active = routes.find(r=>r[0]===params.get("destination")) ?? routes[0];
document.querySelector("#route-value").value=active[0];
const url = id => "?" + new URLSearchParams({pattern,theme,destination:id});
if(params.get("destination")!==active[0] || params.get("pattern")!==pattern || params.get("theme")!==theme) history.replaceState(null,"",url(active[0]));
const node = (tag,cls,text) => { const e=document.createElement(tag); if(cls)e.className=cls; if(text)e.textContent=text; return e; };
const glyph = name => { const e=node("gc-icon"); e.setAttribute("name",name); e.setAttribute("aria-hidden","true"); return e; };
function links(nav,cls="",labelClass=""){
  for(const [id,icon,label] of routes){
    const a=node("a",cls); a.href=url(id); if(id===active[0])a.setAttribute("aria-current","page");
    a.append(glyph(icon),node("span",labelClass,label)); nav.append(a);
  }
  return nav;
}
function bar(variant){
  const nav=node("nav","gc-nav-family "+variant); nav.setAttribute("aria-label","Workspace destinations"); return links(nav);
}
const primary=document.querySelector("#primary"), bottom=document.querySelector("#bottom"), shell=document.querySelector("#shell"), workspace=document.querySelector("#workspace");
document.querySelector("#destination").textContent=active[2];
document.querySelector("#description").textContent=active[3];
for(const item of active[4]){ const li=node("li"); li.append(glyph(active[1]),node("span","",item)); document.querySelector("#items").append(li); }
if(pattern==="top"||pattern==="segmented")primary.append(bar("gc-nav-family--"+pattern));
if(pattern==="inline"||pattern==="stacked")bottom.append(bar("gc-nav-family--dock "+(pattern==="stacked"?"gc-nav-family--stacked ":"")+"gc-nav-family--lens"));
if(pattern==="path"){
  const nav=node("nav","gc-nav-family gc-nav-family--path");nav.setAttribute("aria-label","Location path");
  if(active[0]==="files"){ const current=node("span","","Files");current.setAttribute("aria-current","page");nav.append(current); }
  else {const root=node("a","","Files");root.href=url("files");const sep=node("span","","/");sep.setAttribute("aria-hidden","true");const current=node("span","",active[2]);current.setAttribute("aria-current","page");nav.append(root,sep,current);}
  primary.append(nav);
  for(const route of routes.filter(r=>r[0]!==active[0])){const a=node("a","",route[2]);a.href=url(route[0]);const li=node("li");li.append(a);document.querySelector("#items").append(li);}
}
if(pattern==="viewport"){
  const nav=node("nav","gc-bottom-nav");nav.setAttribute("aria-label","Workspace destinations");links(nav,"gc-bottom-nav__link");bottom.append(nav);
  document.body.classList.add("gc-bottom-nav-content");initBottomNavigation(nav,{content:document.body});
}
if(pattern==="window"){
  const win=node("section","gc-window gc-window--app-shell");
  win.setAttribute("aria-label","Local workspace window");
  const title=node("header","gc-window__titlebar");
  title.append(node("span","gc-heading","Workspace"));
  const content=node("div","gc-window__body");
  content.append(workspace);
  const nav=node("nav","gc-bottom-nav gc-bottom-nav--window");
  nav.setAttribute("aria-label","Window destinations");
  links(nav,"gc-bottom-nav__link");win.append(title,content,nav);shell.append(win);
  initBottomNavigation(nav);
}
if(pattern==="rail"){
  shell.classList.add("gc-navigation-shell");const rail=node("aside","gc-navigation-rail gc-nav-family--rail");
  const toggle=node("button","gc-navigation-rail__toggle");toggle.type="button";toggle.setAttribute("data-gc-rail-toggle","");toggle.setAttribute("aria-controls","rail-links");toggle.append(glyph("menu"),node("span","gc-navigation-rail__toggle-label","Navigation"));
  const nav=node("nav","gc-nav gc-navigation-rail__links");nav.id="rail-links";nav.setAttribute("aria-label","Workspace destinations");links(nav,"","gc-navigation-rail__label");rail.append(toggle,nav);shell.prepend(rail);initNavigationRail(rail,{unknownRoute:"clear"});
  const fallback=bar("gc-nav-family--dock gc-nav-family--stacked");fallback.id="mobile-fallback";bottom.append(fallback);
  // A responsive switch must not strand focus on a hidden navigation surface.
  const phone=matchMedia("(max-width:600px)");
  let focused=null;
  document.addEventListener("focusin",event=>{
    const target=event.target;
    focused=rail.contains(target)||fallback.contains(target)?target:null;
  });
  phone.addEventListener("change",()=>{
    const outgoing=phone.matches?rail:fallback;
    const incoming=phone.matches?fallback:nav;
    const current=document.activeElement;
    const previous=outgoing.contains(current)?current:
      current===document.body&&outgoing.contains(focused)?focused:null;
    if(!previous)return;
    const href=previous.closest("a[href]")?.href;
    const candidates=[...incoming.querySelectorAll("a[href]")];
    const next=candidates.find(a=>a.href===href)??incoming.querySelector('[aria-current="page"]')??candidates[0];
    next?.focus({preventScroll:true});
  });
}
document.body.dataset.navigationReady="true";
