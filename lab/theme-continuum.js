/** Theme Continuum: source-only, explicit local appearance preference. */
import {ATLAS_FAMILIES} from "./theme-atlas.js";
export const themeKey="gc-ui.lab.review.theme.v1";
const valid=(family,mode)=>ATLAS_FAMILIES.includes(family)&&["auto","light","dark"].includes(mode);
const result=(status,preference=null)=>Object.freeze({status,preference});
export function createThemeContinuum(storageProvider){
 if(typeof storageProvider!=="function")throw TypeError("Storage provider required");
 function read(){
  let raw;
  try{raw=storageProvider().getItem(themeKey);}catch{return result("unavailable");}
  if(raw===null)return result("empty");
  if(typeof raw!=="string"||raw.length>128)return result("invalid");
  let data;
  try{data=JSON.parse(raw);}catch{return result("invalid");}
  if(!data||Array.isArray(data)||typeof data!=="object"||Object.keys(data).length!==3||
     !Object.hasOwn(data,"version")||!Object.hasOwn(data,"family")||!Object.hasOwn(data,"mode")||
     data.version!==1||!valid(data.family,data.mode))return result("invalid");
  return result("restored",Object.freeze({family:data.family,mode:data.mode}));
 }
 function save(family,mode){
  if(!valid(family,mode))return "invalid";
  try{
   const storage=storageProvider(),raw=JSON.stringify({version:1,family,mode});
   storage.setItem(themeKey,raw);
   return storage.getItem(themeKey)===raw?"saved":"unavailable";
  }catch{return "unavailable";}
 }
 function forget(){
  try{
   const storage=storageProvider();storage.removeItem(themeKey);
   return storage.getItem(themeKey)===null?"forgotten":"unavailable";
  }catch{return "unavailable";}
 }
 return Object.freeze({read,save,forget});
}
