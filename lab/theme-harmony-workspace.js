import {ATLAS} from "./theme-atlas.js";
import {HARMONY_CONTEXT} from "./theme-harmony-context.js";
import {validateHarmony,lensFill,HARMONY_ROLES} from "./theme-harmony.js";
import {getAccentColor} from "../src/theme.js";
const $=id=>document.getElementById(id);
const family=$("harmony-family"),mode=$("harmony-mode"),canvas=$("harmony-canvas"),text=$("harmony-text"),opacity=$("harmony-opacity");
const groups=$("harmony-groups"),status=$("harmony-status"),failures=$("harmony-failures"),list=$("harmony-failure-list"),preview=$("harmony-preview"),specimen=$("harmony-specimen");
let qualified=null;
for(const [key,p] of Object.entries(ATLAS)){const option=document.createElement("option");option.value=key;option.textContent=p.label;family.append(option);}
const clear=()=>{
 qualified=null;preview.disabled=true;specimen.hidden=true;groups.replaceChildren();list.replaceChildren();failures.hidden=true;failures.open=false;
 for(const field of [canvas,text,opacity])field.removeAttribute("aria-invalid");
};
function audit(){
 clear();
 const base=ATLAS[family.value][mode.value];
 const alpha=Number(opacity.value);
 const validHex=v=>/^#[0-9a-fA-F]{6}$/.test(v);
 if(!validHex(canvas.value)||!validHex(text.value)||opacity.value===""||!Number.isInteger(alpha)||alpha<0||alpha>100){
  if(!validHex(canvas.value))canvas.setAttribute("aria-invalid","true");
  if(!validHex(text.value))text.setAttribute("aria-invalid","true");
  if(opacity.value===""||!Number.isInteger(alpha)||alpha<0||alpha>100)opacity.setAttribute("aria-invalid","true");
  status.textContent="Invalid draft. Use six-digit hex colors and opacity from 0 to 100.";
  return;
 }
 const draft={...base,canvas:canvas.value,text:text.value,"lens-fill":lensFill(base["lens-solid"],alpha/100)};
 const r=validateHarmony(draft,mode.value,HARMONY_CONTEXT);
 if(!r.valid){status.textContent="Invalid draft: "+r.reason;return;}
 status.textContent=(r.passed?"Qualified for sampled preview. ":"Draft needs correction. ")+(r.checks.length-r.failures.length)+" of "+r.checks.length+" checks passed.";
 for(const g of r.groups){const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=g.name;dd.textContent=g.ratio.toFixed(2)+":1 · "+(g.passed?"Pass":"Fail");row.append(dt,dd);groups.append(row);}
 for(const f of r.failures){const li=document.createElement("li");li.textContent=f.role+" / "+f.background+": "+f.ratio.toFixed(2)+":1 (minimum "+f.minimum+":1)";list.append(li);}
 failures.hidden=r.passed;
 if(r.passed){qualified=Object.freeze({draft:Object.freeze(draft),mode:mode.value});preview.disabled=false;}
}
function reset(){
 const base=ATLAS[family.value][mode.value];canvas.value=base.canvas;text.value=base.text;
 opacity.value=String(Math.round(Number(base["lens-fill"].split(",").at(-1).slice(0,-1))*100));audit();
}
family.addEventListener("change",reset);mode.addEventListener("change",reset);
for(const field of [canvas,text,opacity])field.addEventListener("input",()=>{clear();status.textContent="Draft changed. Check again before preview.";});
$("harmony-form").addEventListener("submit",e=>{e.preventDefault();audit();});
$("harmony-reset").addEventListener("click",reset);
preview.addEventListener("click",()=>{
 if(!qualified)return;
 specimen.dataset.gcTheme=qualified.mode;specimen.style.colorScheme=qualified.mode;
 for(const role of HARMONY_ROLES)specimen.style.setProperty("--gc-"+role,qualified.draft[role]);
 specimen.style.setProperty("--gc-brand",getAccentColor("lagoon",qualified.mode));
 specimen.hidden=false;
});
reset();
