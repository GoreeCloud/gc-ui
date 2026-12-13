/** Theme Studio — portable, bounded paired palette drafts. No storage or DOM. */
import {ATLAS} from "./theme-atlas.js";
import {HARMONY_HEX_ROLES,lensFill,validateHarmony} from "./theme-harmony.js";
import {HARMONY_CONTEXT} from "./theme-harmony-context.js";
export const STUDIO_LIMIT=4096;
export const STUDIO_ROLES=Object.freeze([...HARMONY_HEX_ROLES,"opacity"]);
const exact=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const validName=name=>typeof name==="string"&&/^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/.test(name)&&name.trim()===name;
const hex=/^#[0-9A-Fa-f]{6}$/;
export function createStudioDraft(family){
 if(!Object.hasOwn(ATLAS,family))throw RangeError("Unknown base family");
 const p=ATLAS[family];
 const variant=mode=>({...Object.fromEntries(HARMONY_HEX_ROLES.map(k=>[k,p[mode][k]])),opacity:Math.round(Number(p[mode]["lens-fill"].split(",").at(-1).slice(0,-1))*100)});
 return {version:1,name:p.label+" custom",light:variant("light"),dark:variant("dark")};
}
export function qualifyStudioDraft(draft){
 const invalid=reason=>Object.freeze({valid:false,passed:false,reason,theme:null,audits:null});
 if(!exact(draft,["version","name","light","dark"])||draft.version!==1||!validName(draft.name))return invalid("Expected version 1, a 1–40 character theme name, and both appearance variants.");
 const variants={},audits={};
 for(const mode of ["light","dark"]){
  const v=draft[mode];
  if(!exact(v,STUDIO_ROLES)||!Number.isInteger(v.opacity)||v.opacity<0||v.opacity>100||!HARMONY_HEX_ROLES.every(k=>typeof v[k]==="string"&&v[k].length===7&&hex.test(v[k])))return invalid("Invalid "+mode+" palette. Use exact roles, six-digit hex colors and integer opacity 0–100.");
  const colors=Object.fromEntries(HARMONY_HEX_ROLES.map(k=>[k,v[k].toUpperCase()]));
  variants[mode]=Object.freeze({...colors,opacity:v.opacity});
  audits[mode]=validateHarmony({...colors,"lens-fill":lensFill(colors["lens-solid"],v.opacity/100)},mode,HARMONY_CONTEXT);
 }
 const passed=Object.values(audits).every(r=>r.valid&&r.passed);
 return Object.freeze({valid:true,passed,reason:passed?null:"Both variants must pass the sampled contrast audit.",theme:Object.freeze({version:1,name:draft.name,...variants}),audits:Object.freeze(audits)});
}
export function importStudioTheme(raw){
 if(typeof raw!=="string"||raw.length>STUDIO_LIMIT)return Object.freeze({valid:false,passed:false,reason:"Theme JSON exceeds the 4096-character limit or is not text.",theme:null,audits:null});
 let data;try{data=JSON.parse(raw);}catch{return Object.freeze({valid:false,passed:false,reason:"Invalid JSON.",theme:null,audits:null});}
 return qualifyStudioDraft(data);
}
export function exportStudioTheme(draft){
 const r=qualifyStudioDraft(draft);
 if(!r.passed)throw RangeError(r.reason);
 return JSON.stringify(r.theme,null,2);
}
