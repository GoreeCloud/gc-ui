/** Theme Vault — bounded, explicitly managed local paired theme collection. */
import {qualifyStudioDraft} from "./theme-studio.js";
export const vaultKey="gc-ui.lab.studio.vault.v1";
export const VAULT_CAPACITY=12;
export const VAULT_LIMIT=24576;
const empty=Object.freeze([]);
const snapshot=(status,themes=empty,revision=null)=>Object.freeze({status,themes,revision});
const identity=name=>name.toLowerCase();
function decode(raw){
 if(raw===null)return snapshot("ready");
 if(typeof raw!=="string"||raw.length>VAULT_LIMIT)return snapshot("invalid");
 let data;try{data=JSON.parse(raw);}catch{return snapshot("invalid");}
 if(!data||Array.isArray(data)||typeof data!=="object"||Object.keys(data).length!==2||
 !Object.hasOwn(data,"version")||!Object.hasOwn(data,"themes")||data.version!==1||
 !Array.isArray(data.themes)||data.themes.length>VAULT_CAPACITY)return snapshot("invalid");
 const themes=[],names=new Set();
 for(const theme of data.themes){
  const r=qualifyStudioDraft(theme);
  if(!r.passed||names.has(identity(r.theme.name)))return snapshot("invalid");
  names.add(identity(r.theme.name));themes.push(r.theme);
 }
 return snapshot("ready",Object.freeze(themes),raw);
}
export function createThemeVault(storageProvider){
 if(typeof storageProvider!=="function")throw TypeError("Storage provider required");
 function read(){try{return decode(storageProvider().getItem(vaultKey));}catch{return snapshot("unavailable");}}
 function update(expected,change){
  try{
   const store=storageProvider(),current=decode(store.getItem(vaultKey));
   if(current.status!=="ready")return current.status;
   if(!expected||expected.status!=="ready"||expected.revision!==current.revision)return "changed";
   const next=change(current.themes);
   if(typeof next==="string")return next;
   const raw=next.length?JSON.stringify({version:1,themes:next}):null;
   if(raw!==null&&raw.length>VAULT_LIMIT)return "full";
   if(store.getItem(vaultKey)!==current.revision)return "changed";
   if(raw===null)store.removeItem(vaultKey);else store.setItem(vaultKey,raw);
   return store.getItem(vaultKey)===raw?"ok":"unavailable";
  }catch{return "unavailable";}
 }
 function save(expected,draft){
  const r=qualifyStudioDraft(draft);if(!r.passed)return "unqualified";
  return update(expected,themes=>{
   if(themes.some(t=>identity(t.name)===identity(r.theme.name)))return "duplicate";
   if(themes.length>=VAULT_CAPACITY)return "full";
   return [...themes,r.theme];
  });
 }
 function remove(expected,name){
  return update(expected,themes=>themes.some(t=>t.name===name)?themes.filter(t=>t.name!==name):"missing");
 }
 return Object.freeze({read,save,remove});
}
