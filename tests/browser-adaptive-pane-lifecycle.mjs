import assert from "node:assert/strict";
export async function verifyAdaptivePaneLifecycle({browser}){
 const result=await browser.evaluate(`(async()=>{
 const {initAdaptivePane}=await import("/lab/adaptive-pane.js");
 const host=document.createElement("div");host.innerHTML='<section><button>First</button><button>Fallback</button></section><section hidden><button hidden>Back</button><h2 tabindex="-1">Detail</h2><input></section>';
 document.body.append(host);
 const [primary,detail]=host.children,[first,fallback]=primary.children,[back,heading,input]=detail.children;
 const media=new EventTarget();media.matches=true;
 const resize=v=>{media.matches=v;media.dispatchEvent(new Event("change"))};
 let target=first,returns=0,hides=0;
 const options={primary,detail,back,heading,fallback,media,returnTarget:()=>{returns++;return target},beforeHideDetail:()=>{hides++}};
 const check=(v,m)=>{if(!v)throw Error(m)};
 let pane;
 try{
  pane=initAdaptivePane(options);check(!primary.hidden&&detail.hidden&&back.hidden,"initial visibility");
  let duplicate=false;try{initAdaptivePane(options)}catch(e){duplicate=/owner/.test(e.message)}check(duplicate,"duplicate owner");
  check(!pane.showDetail(),"unavailable detail");pane.setAvailable(true);first.focus();check(pane.showDetail()&&primary.hidden&&!detail.hidden&&document.activeElement===heading,"entry");
  const before=returns;back.click();check(returns===before+1&&document.activeElement===first,"exactly one restore");
  pane.showDetail();first.remove();back.click();check(document.activeElement===fallback,"detached return fallback");
  target=detail.querySelector("input");pane.showDetail();pane.showPrimary({focus:true});check(document.activeElement===fallback,"foreign target fallback");
  const blocked=document.createElement("button");blocked.textContent="Unavailable target";primary.append(blocked);target=blocked;
  for(const attr of ["hidden","inert","disabled"]){blocked.setAttribute(attr,"");pane.showDetail();pane.showPrimary({focus:true});check(document.activeElement===fallback,attr+" return fallback");blocked.removeAttribute(attr);}
  blocked.remove();target=first;
  pane.showDetail();input.focus();resize(false);check(!primary.hidden&&!detail.hidden&&document.activeElement===input,"wide preserve detail focus");
  resize(true);check(primary.hidden&&document.activeElement===input,"compact preserve detail focus");
  pane.setAvailable(false);check(detail.hidden&&!primary.hidden&&document.activeElement===fallback,"invalidated selection");
  pane.setAvailable(true);pane.showDetail();const e=new KeyboardEvent("keydown",{key:"Escape",ctrlKey:true,bubbles:true,cancelable:true});heading.dispatchEvent(e);check(!e.defaultPrevented&&!detail.hidden,"modified escape");
  pane.destroy();check(!primary.hidden&&detail.hidden&&back.hidden&&document.activeElement===fallback,"destroy restore and focus");
  const count=hides;pane.destroy();pane.setAvailable(true);check(!pane.showDetail(),"disposed no-op");resize(false);check(detail.hidden&&hides===count,"detached listeners");
  pane=initAdaptivePane(options);check(!detail.hidden,"remount");pane.destroy();check(detail.hidden,"remount cleanup");
  let invalid=false;try{initAdaptivePane({...options,fallback:input})}catch(e){invalid=e instanceof TypeError}check(invalid,"invalid fallback");
  let failed=false;
  // Original detail is hidden, so use a visible detail for initialization rollback.
  detail.hidden=false;try{initAdaptivePane({...options,beforeHideDetail:()=>{throw Error("hook")},media:Object.assign(new EventTarget(),{matches:true})})}catch(e){failed=e.message==="hook"}
  check(failed&&!detail.hidden,"failed init rollback");
  pane=initAdaptivePane(options);pane.destroy();
  // Preserve exact attribute values and release ownership even if a teardown hook fails.
  detail.setAttribute("hidden","until-found");let failDestroy=false;
  pane=initAdaptivePane({...options,beforeHideDetail:()=>{if(failDestroy)throw Error("teardown")}});
  failDestroy=true;let disposed=false;try{pane.destroy()}catch(e){disposed=e.message==="teardown"}
  check(disposed&&detail.getAttribute("hidden")==="until-found","teardown rollback");
  pane=initAdaptivePane(options);pane.destroy();check(detail.getAttribute("hidden")==="until-found","exact hidden restoration");
  return "passed";
 }finally{pane?.destroy();host.remove()}
 })()`);
 assert.equal(result,"passed");console.log("Adaptive pane lifecycle: duplicate owner, return fallback, selection invalidation, cleanup, remount and failed init rollback passed");
}
