// Source-preview inline disclosure. No global listeners or persistence.
export function initDisclosure({trigger,panel,close=null,onChange=()=>{}}){
 const doc=trigger.ownerDocument;
 let disposed=false;
 function setOpen(open){
  if(disposed||typeof open!=="boolean")return false;
  if(!open&&panel.contains(doc.activeElement))trigger.focus();
  panel.hidden=!open;
  trigger.setAttribute("aria-expanded",String(open));
  onChange(open);
  return true;
 }
 function toggle(){setOpen(panel.hidden);}
 function dismiss(){
  if(!panel.hidden&&setOpen(false))trigger.focus();
 }
 function key(event){
  if(!panel.hidden&&event.key==="Escape"&&!event.defaultPrevented&&!event.isComposing){
   event.preventDefault();event.stopPropagation();dismiss();
  }
 }
 setOpen(false);
 trigger.addEventListener("click",toggle);
 panel.addEventListener("keydown",key);
 close?.addEventListener("click",dismiss);
 return Object.freeze({
  setOpen,
  dispose(){
   if(disposed)return;
   setOpen(false);
   disposed=true;
   trigger.removeEventListener("click",toggle);
   panel.removeEventListener("keydown",key);
   close?.removeEventListener("click",dismiss);
  }
 });
}
