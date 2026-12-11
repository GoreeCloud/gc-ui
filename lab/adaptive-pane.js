// Deferred reference controller. Owns visibility, not selection, history or data.
const ownedPanes=new WeakSet();
export function initAdaptivePane({primary,detail,back,heading,restoreFocus,
 media=primary?.ownerDocument?.defaultView?.matchMedia("(max-width:760px)"),beforeHideDetail=()=>{}}={}){
 if(!primary||!detail||!back||!heading||primary===detail||primary.contains(detail)||detail.contains(primary)||!detail.contains(back)||!detail.contains(heading)||typeof restoreFocus!=="function")throw new TypeError("Invalid adaptive pane elements");
 if(!primary.ownerDocument||[detail,back,heading].some(el=>el.ownerDocument!==primary.ownerDocument)||back===heading||
    typeof heading.focus!=="function"||typeof beforeHideDetail!=="function"||
    typeof media?.matches!=="boolean"||typeof media.addEventListener!=="function"||typeof media.removeEventListener!=="function")
  throw new TypeError("Invalid adaptive pane lifecycle");
 if(ownedPanes.has(primary)||ownedPanes.has(detail))throw new Error("Adaptive pane already initialized");
 let available=false,destination="primary",destroyed=false;
 const doc=primary.ownerDocument;
 const original=[primary,detail,back].map(el=>[el,el.hidden]);
 function render(){
  if(destroyed)return;
  const active=doc.activeElement,compact=media.matches;
  const hidePrimary=compact&&available&&destination==="detail";
  const hideDetail=compact&&!hidePrimary;
  if(hideDetail&&!detail.hidden)beforeHideDetail();
  primary.hidden=hidePrimary;detail.hidden=hideDetail;back.hidden=!hidePrimary;
  // Move focus only when its current destination becomes unavailable.
  if(hidePrimary&&primary.contains(active))heading.focus();
  else if(hideDetail&&detail.contains(active))restoreFocus();
  else if(!compact&&active===back)heading.focus();
 }
 function showPrimary({focus=false}={}){
  if(destroyed)return;
  destination="primary";render();if(focus)restoreFocus();
 }
 function showDetail(){
  if(destroyed||!available)return false;
  destination="detail";render();if(media.matches&&doc.activeElement!==heading)heading.focus();return true;
 }
 function setAvailable(value){
  if(destroyed)return;
  available=Boolean(value);if(!available)destination="primary";render();
 }
 function onResize(){
  if(media.matches)destination=available&&detail.contains(doc.activeElement)?"detail":"primary";
  render();
 }
 function onBack(){showPrimary({focus:true});}
 function onKey(event){
  if(!media.matches||destination!=="detail"||event.key!=="Escape"||event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||detail.querySelector(":popover-open,dialog[open]"))return;
  event.preventDefault();showPrimary({focus:true});
 }
 function detach(){
  back.removeEventListener("click",onBack);detail.removeEventListener("keydown",onKey);media.removeEventListener("change",onResize);
  ownedPanes.delete(primary);ownedPanes.delete(detail);
 }
 ownedPanes.add(primary);ownedPanes.add(detail);
 try{
  back.addEventListener("click",onBack);detail.addEventListener("keydown",onKey);media.addEventListener("change",onResize);
  render();
 }catch(error){detach();for(const [el,hidden] of original)el.hidden=hidden;throw error}
 return Object.freeze({showPrimary,showDetail,setAvailable,destroy(){
  if(destroyed)return;
  destroyed=true;detach();
  try{beforeHideDetail()}finally{for(const [el,hidden] of original)el.hidden=hidden}
 }});
}
