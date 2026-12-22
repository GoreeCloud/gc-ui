// Lab controller, not a package export: one owner per pane, no business or routing state.
const owners=new WeakMap();
export function initAdaptivePane({primary,detail,back,heading,returnTarget,fallback,
 media,beforeHideDetail=()=>{}}={}){
 const doc=primary?.ownerDocument;
 const view=doc?.defaultView;
 const elements=[primary,detail,back,heading,fallback];
 if(!view||elements.some(el=>!(el instanceof view.HTMLElement)||!el.isConnected||el.ownerDocument!==doc)||
  primary===detail||primary.contains(detail)||detail.contains(primary)||back===heading||
  !detail.contains(back)||!detail.contains(heading)||!primary.contains(fallback)||
  typeof returnTarget!=="function"||typeof beforeHideDetail!=="function")
  throw new TypeError("Invalid adaptive pane elements or callbacks");
 media??=view.matchMedia("(max-width:760px)");
 if(typeof media.matches!=="boolean"||typeof media.addEventListener!=="function"||typeof media.removeEventListener!=="function")
  throw new TypeError("Invalid adaptive pane media query");
 if(owners.has(primary)||owners.has(detail))throw new Error("Adaptive pane already has an owner");
 const original=[primary,detail,back].map(el=>[el,el.getAttribute("hidden")]);
 let available=false,destination="primary",destroyed=false;
 function focus(el,within){
  if(!(el instanceof view.HTMLElement)||!el.isConnected||!within.contains(el)||el.closest("[hidden],[inert]")||!el.getClientRects().length)return false;
  el.focus();return doc.activeElement===el;
 }
 function restore(){return focus(returnTarget(),primary)||focus(fallback,primary);}
 function render(forceReturn=false){
  if(destroyed)return;
  const active=doc.activeElement,compact=media.matches;
  const hidePrimary=compact&&available&&destination==="detail";
  const hideDetail=compact&&!hidePrimary;
  if(hideDetail&&!detail.hidden)beforeHideDetail();
  primary.hidden=hidePrimary;detail.hidden=hideDetail;back.hidden=!hidePrimary;
  if(hidePrimary&&primary.contains(active))focus(heading,detail);
  else if(!hidePrimary&&(forceReturn||(hideDetail&&detail.contains(active))))restore();
  else if(!compact&&active===back)focus(heading,detail);
 }
 function showPrimary({focus=false}={}){
  if(destroyed)return;
  destination="primary";render(focus);
 }
 function showDetail(){
  if(destroyed||!available)return false;
  destination="detail";render();
  if(media.matches&&doc.activeElement!==heading)focus(heading,detail);
  return true;
 }
 function setAvailable(value){
  if(destroyed)return;
  available=Boolean(value);if(!available)destination="primary";render();
 }
 function onResize(){
  if(media.matches)destination=available&&detail.contains(doc.activeElement)?"detail":"primary";
  render();
 }
 function onBack(){if(!back.hidden)showPrimary({focus:true});}
 function onKey(event){
  if(!media.matches||destination!=="detail"||event.key!=="Escape"||event.defaultPrevented||event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||detail.querySelector(":popover-open,dialog[open]"))return;
  event.preventDefault();showPrimary({focus:true});
 }
 function detach(){
  back.removeEventListener("click",onBack);detail.removeEventListener("keydown",onKey);media.removeEventListener("change",onResize);
  owners.delete(primary);owners.delete(detail);
  for(const [el,hidden] of original)if(hidden===null)el.removeAttribute("hidden");else el.setAttribute("hidden",hidden);
 }
 function destroy(){
  if(destroyed)return;
  destroyed=true;
  const active=doc.activeElement;
  try{beforeHideDetail();}finally{
   detach();
   if(detail.contains(active)&&active.closest("[hidden],[inert]"))restore();
   else if(primary.contains(active)&&active.closest("[hidden],[inert]"))focus(heading,detail);
  }
 }
 owners.set(primary,true);owners.set(detail,true);
 try{
  back.addEventListener("click",onBack);detail.addEventListener("keydown",onKey);media.addEventListener("change",onResize);render();
 }catch(error){destroyed=true;detach();throw error;}
 return Object.freeze({showPrimary,showDetail,setAvailable,destroy});
}
