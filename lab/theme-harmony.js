/** Theme Harmony — bounded, source-only semantic palette audit. */
import {contrastRatio} from "../src/theme.js";
export const HARMONY_HEX_ROLES=Object.freeze(["canvas","surface","surface-tonal","text","text-soft","outline","outline-soft","lens-solid","focus-ring"]);
export const HARMONY_ROLES=Object.freeze([...HARMONY_HEX_ROLES,"lens-fill"]);
const hex=/^#[0-9a-fA-F]{6}$/;
const rgba=/^rgba\((\d{1,3}),(\d{1,3}),(\d{1,3}),(0(?:\.\d{1,3})?|1(?:\.0{1,3})?|\.\d{1,3})\)$/;
const rgb=value=>value.slice(1).match(/../g).map(v=>parseInt(v,16));
function mix(fg,bg,alpha){
 return "#"+rgb(fg).map((v,i)=>Math.round(v*alpha+rgb(bg)[i]*(1-alpha)).toString(16).padStart(2,"0")).join("").toUpperCase();
}
export function lensFill(solid,alpha){
 if(typeof solid!=="string"||!hex.test(solid)||typeof alpha!=="number"||!Number.isFinite(alpha)||alpha<0||alpha>1||Math.abs(Math.round(alpha*1000)-alpha*1000)>1e-8)throw RangeError("Invalid Lens fill");
 return "rgba("+rgb(solid).join(",")+","+alpha+")";
}
export function validateHarmony(palette,mode,context){
 const invalid=reason=>Object.freeze({valid:false,passed:false,reason,checks:Object.freeze([]),failures:Object.freeze([]),groups:Object.freeze([])});
 if(!["light","dark"].includes(mode))return invalid("Unknown appearance");
 if(!palette||typeof palette!=="object"||Array.isArray(palette)||Object.keys(palette).length!==HARMONY_ROLES.length||!HARMONY_ROLES.every(k=>Object.hasOwn(palette,k)))return invalid("Unexpected palette roles");
 for(const key of HARMONY_HEX_ROLES)if(typeof palette[key]!=="string"||!hex.test(palette[key]))return invalid("Invalid "+key+" color");
 const fill=typeof palette["lens-fill"]==="string"&&palette["lens-fill"].length<=32?rgba.exec(palette["lens-fill"]):null;
 if(!fill||fill.slice(1,4).some((v,i)=>Number(v)!==rgb(palette["lens-solid"])[i]))return invalid("Lens fill must use the solid Lens color");
 const alpha=Number(fill[4]);
 const status=context?.semantic?.[mode],accents=context?.accents;
 const names=["iris","lagoon","ember","moss","neutral"];
 if(!status||!accents||!["positive","warning","negative"].every(k=>typeof status[k]==="string"&&hex.test(status[k]))||!names.every(k=>typeof accents[k]?.[mode]?.brand==="string"&&hex.test(accents[k][mode].brand)))return invalid("Missing trusted semantic color context");
 const roles=[
  ["Text","text",palette.text,4.5],["Text","text-soft",palette["text-soft"],4.5],
  ["Boundary","outline",palette.outline,3],["Boundary","focus-ring",palette["focus-ring"],3],
  ...["positive","warning","negative"].map(k=>["Status",k,status[k],4.5]),
  ...names.map(k=>["Accent",k,accents[k][mode].brand,4.5])
 ];
 const opaque=["canvas","surface","surface-tonal","lens-solid"].map(k=>[k,palette[k]]);
 const backgrounds=[...opaque,...[["black","#000000"],["white","#FFFFFF"],...opaque].map(([k,v])=>["Lens over "+k,mix(palette["lens-solid"],v,alpha)])];
 const checks=Object.freeze(backgrounds.flatMap(([background,bg])=>roles.map(([group,role,fg,minimum])=>{
  const ratio=contrastRatio(fg,bg);return Object.freeze({group,role,background,ratio,minimum,passed:ratio>=minimum});
 })));
 const failures=Object.freeze(checks.filter(c=>!c.passed));
 const groups=Object.freeze(["Text","Boundary","Status","Accent"].map(name=>{
  const subset=checks.filter(c=>c.group===name),worst=subset.reduce((a,b)=>a.ratio<b.ratio?a:b);
  return Object.freeze({name,ratio:worst.ratio,minimum:worst.minimum,passed:subset.every(c=>c.passed)});
 }));
 return Object.freeze({valid:true,passed:failures.length===0,reason:null,checks,failures,groups});
}
