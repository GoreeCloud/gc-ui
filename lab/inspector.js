import {initDisclosure} from "./disclosure.js";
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
 const disclosure=initDisclosure({trigger,panel,close});
 let disposed=false;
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
 update(null);
 return Object.freeze({update,dispose(){
  if(disposed)return;
  disclosure.dispose();update(null);disposed=true;
 }});
}
