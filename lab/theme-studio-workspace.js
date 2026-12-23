import {ATLAS} from "./theme-atlas.js";
import {HARMONY_HEX_ROLES,lensFill} from "./theme-harmony.js";
import {HARMONY_CONTEXT} from "./theme-harmony-context.js";
import {createStudioDraft,qualifyStudioDraft,importStudioTheme,exportStudioTheme} from "./theme-studio.js";
import {createThemeVault,VAULT_CAPACITY} from "./theme-vault.js";
const $=id=>document.getElementById(id);
const base=$("studio-base"),mode=$("studio-mode"),name=$("studio-name"),status=$("studio-status"),preview=$("studio-preview"),specimen=$("studio-specimen"),output=$("studio-json"),transfer=$("studio-transfer-status"),exportButton=$("studio-export");
const fields=new Map(),labels={"canvas":"Background","surface":"Surface","surface-tonal":"Tinted surface","text":"Main text","text-soft":"Secondary text","outline":"Outline","outline-soft":"Separator","lens-solid":"Translucent surface","focus-ring":"Focus ring","opacity":"Translucent opacity (%)"},pickers=new Map();
let draft=createStudioDraft("porcelain"),qualified=null;
const vault=createThemeVault(()=>window.localStorage),vaultSelect=$("vault-selection"),vaultStatus=$("vault-status"),vaultSave=$("vault-save"),vaultLoad=$("vault-load"),vaultRemove=$("vault-remove");
let vaultState=vault.read();
function vaultControls(){
 const ready=vaultState.status==="ready",selected=ready&&vaultState.themes.some(t=>t.name===vaultSelect.value);
 vaultSave.disabled=!ready||!qualified;
 vaultLoad.disabled=!selected;vaultRemove.disabled=!selected;vaultSelect.disabled=!ready||vaultState.themes.length===0;
}
function refreshVault(message){
 const previous=vaultSelect.value;vaultState=vault.read();vaultSelect.replaceChildren();
 const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Choose a saved theme";vaultSelect.append(placeholder);
 for(const t of vaultState.themes){const option=document.createElement("option");option.value=t.name;option.textContent=t.name;vaultSelect.append(option);}
 vaultSelect.value=vaultState.themes.some(t=>t.name===previous)?previous:"";
 vaultControls();
 const summary=vaultState.status==="ready"?vaultState.themes.length+" of "+VAULT_CAPACITY+" saved themes.":vaultState.status==="invalid"?"Saved themes are invalid and could not be read. Nothing was changed.":"Saved themes are unavailable in this browser.";
 vaultStatus.textContent=(message?message+" ":"")+summary;
}
const vaultMessages={ok:"Saved.",duplicate:"Name already exists. Choose a different name; no overwrite.",full:"Collection full. Remove a theme before saving another.",changed:"Collection changed. Review the refreshed list before retrying.",unqualified:"Draft must pass both variants.",invalid:"Collection invalid; original data preserved.",unavailable:"Storage operation could not be verified.",missing:"Selected theme no longer exists."};
vaultSelect.addEventListener("change",vaultControls);
$("vault-refresh").addEventListener("click",()=>refreshVault());
vaultSave.addEventListener("click",()=>{
 if(!qualified)return;
 const result=vault.save(vaultState,qualified);refreshVault(vaultMessages[result]);
 if(result==="ok"){vaultSelect.value=qualified.name;vaultControls();}
});
vaultLoad.addEventListener("click",()=>{
 const current=vault.read();
 if(current.status!=="ready"||current.revision!==vaultState.revision){refreshVault("Collection changed or unavailable. No draft loaded.");return;}
 const selected=current.themes.find(t=>t.name===vaultSelect.value);if(!selected)return;
 draft=JSON.parse(JSON.stringify(selected));showFields();audit();refreshVault("Saved theme loaded. Both draft variants replaced.");
});
vaultRemove.addEventListener("click",()=>{
 const result=vault.remove(vaultState,vaultSelect.value);
 refreshVault(result==="ok"?"Selected theme removed. Current draft unchanged.":vaultMessages[result]);
});
for(const [key,p] of Object.entries(ATLAS)){const option=document.createElement("option");option.value=key;option.textContent=p.label;base.append(option);}
for(const role of [...HARMONY_HEX_ROLES,"opacity"]){
 const label=document.createElement("label"),input=document.createElement("input");
 label.textContent=labels[role];input.id="studio-"+role;input.className="gc-input";input.dir="ltr";input.autocomplete="off";input.spellcheck=false;
 if(role==="opacity"){input.type="number";input.min="0";input.max="100";input.step="1";}else{input.type="text";input.maxLength=7;}
 const row=document.createElement("span");row.className="ts-color";
 if(role!=="opacity"){
  // The picker and the code edit the same value.
  const picker=document.createElement("input");picker.type="color";picker.id="studio-"+role+"-picker";picker.dir="ltr";picker.setAttribute("aria-label",labels[role]+" color picker");
  picker.addEventListener("input",()=>{input.value=picker.value.toUpperCase();input.dispatchEvent(new Event("input"));});
  pickers.set(role,picker);row.append(picker);
 }
 row.append(input);label.append(row);$("studio-fields").append(label);fields.set(role,input);
 input.addEventListener("input",()=>{draft[mode.value][role]=role==="opacity"?(input.value===""?null:Number(input.value)):input.value;transfer.textContent="";showPicker(role);invalidate();});
}
function invalidate(){
 qualified=null;preview.disabled=true;exportButton.disabled=true;specimen.hidden=true;
 $("studio-results").replaceChildren();$("studio-failure-list").replaceChildren();$("studio-failures").hidden=true;$("studio-failures").open=false;
 status.textContent="Draft changed. Check both variants before preview or export.";vaultControls();
}
function showPicker(role){const picker=pickers.get(role),value=fields.get(role).value;if(picker&&/^#[0-9a-f]{6}$/i.test(value))picker.value=value.toLowerCase();}
function showFields(){name.value=draft.name;for(const [role,input] of fields){input.value=draft[mode.value][role]??"";showPicker(role);}}
function audit(){
 invalidate();const r=qualifyStudioDraft(draft);
 if(!r.valid){status.textContent=r.reason;return;}
 let passed=0;
 for(const appearance of ["light","dark"]){
  const a=r.audits[appearance],n=a.checks.length-a.failures.length;passed+=n;
  const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=appearance==="light"?"Light":"Dark";dd.textContent=n+" / 120 · "+(a.passed?"Pass":"Fail");row.append(dt,dd);$("studio-results").append(row);
  for(const f of a.failures){const li=document.createElement("li");li.textContent=appearance+" / "+f.role+" / "+f.background+": "+f.ratio.toFixed(2)+":1 (minimum "+f.minimum+":1)";$("studio-failure-list").append(li);}
 }
 status.textContent=(r.passed?"Ready to preview, save and export. ":"Light and dark must both pass. ")+passed+" of 240 checks passed.";
 $("studio-failures").hidden=r.passed;
 if(r.passed){qualified=r.theme;preview.disabled=false;exportButton.disabled=false;}vaultControls();
}
name.addEventListener("input",()=>{draft.name=name.value;transfer.textContent="";invalidate();});
mode.addEventListener("change",()=>{showFields();specimen.hidden=true;});
$("studio-load").addEventListener("click",()=>{draft=createStudioDraft(base.value);showFields();audit();transfer.textContent="Base loaded. Both draft variants replaced.";});
$("studio-form").addEventListener("submit",e=>{e.preventDefault();audit();});
preview.addEventListener("click",()=>{
 if(!qualified)return;
 const m=mode.value,v=qualified[m];specimen.style.colorScheme=m;
 for(const k of HARMONY_HEX_ROLES)specimen.style.setProperty("--gc-"+k,v[k]);
 specimen.style.setProperty("--gc-lens-fill",lensFill(v["lens-solid"],v.opacity/100));
 specimen.style.setProperty("--gc-brand",HARMONY_CONTEXT.accents.lagoon[m].brand);
 specimen.style.setProperty("--gc-positive",HARMONY_CONTEXT.semantic[m].positive);
 specimen.hidden=false;
});
exportButton.addEventListener("click",()=>{if(!qualified)return;output.value=exportStudioTheme(qualified);transfer.textContent="Theme text is ready. Copy it to keep it.";});
output.addEventListener("input",()=>{transfer.textContent="JSON edited. Import checks both variants before replacing the draft.";});
$("studio-import").addEventListener("click",()=>{
 const r=importStudioTheme(output.value);
 if(!r.passed){transfer.textContent="Import rejected. Current draft unchanged. "+r.reason;return;}
 draft=JSON.parse(JSON.stringify(r.theme));showFields();audit();transfer.textContent="Theme imported. The draft was replaced.";
});
showFields();audit();refreshVault();
