// Source preview: local contextual metadata, not a filesystem or action API.
export function inspectSample(sample){
 if(sample===null)return null;
 if(!sample||typeof sample.name!=="string"||!sample.name.trim()||
    typeof sample.kind!=="string"||!sample.kind.trim()||
    typeof sample.body!=="string"||typeof sample.favorite!=="boolean")
  throw new TypeError("Invalid sample metadata");
 return Object.freeze({
  name:sample.name,kind:sample.kind,
  lines:sample.body===""?0:sample.body.split(/\r\n|\r|\n/).length,
  favorite:sample.favorite
 });
}
export function initInspector({trigger,panel,close,empty,properties,fields}){
 const doc=trigger.ownerDocument;
 let disposed=false;
 function setOpen(open){
  if(disposed)return false;
  if(!open&&panel.contains(doc.activeElement))trigger.focus();
  panel.hidden=!open;
  trigger.setAttribute("aria-expanded",String(open));
  return true;
 }
 function toggle(){setOpen(panel.hidden);}
 function dismiss(){setOpen(false);trigger.focus();}
 function key(event){
  if(event.key==="Escape"&&!event.defaultPrevented&&!event.isComposing){
   event.preventDefault();event.stopPropagation();dismiss();
  }
 }
 function update(sample){
  if(disposed)return;
  const data=inspectSample(sample);
  empty.hidden=!!data;
  properties.hidden=!data;
  fields.name.textContent=data?.name??"";
  fields.kind.textContent=data?.kind??"";
  fields.lines.textContent=data?String(data.lines):"";
  fields.favorite.textContent=data?(data.favorite?"Yes":"No"):"";
 }
 trigger.addEventListener("click",toggle);
 close.addEventListener("click",dismiss);
 panel.addEventListener("keydown",key);
 setOpen(false);update(null);
 return Object.freeze({update,dispose(){
  if(disposed)return;
  setOpen(false);update(null);disposed=true;
  trigger.removeEventListener("click",toggle);
  close.removeEventListener("click",dismiss);
  panel.removeEventListener("keydown",key);
 }});
}
