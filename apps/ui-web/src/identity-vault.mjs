import {serializeProject,parseProject} from './foundry-model.mjs';
import {serializeWordmark,parseWordmark} from './wordmark-model.mjs';
export const VAULT_BYTES=160*1024;
function fields(value,keys){
 return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
}
function settings(value){
 if(!fields(value,['mono','androidBackground','appleBackground'])||typeof value.mono!=='boolean'||
 ![value.androidBackground,value.appleBackground].every(s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)))throw Error('Invalid export settings');
 return {mono:value.mono,androidBackground:value.androidBackground.toLowerCase(),appleBackground:value.appleBackground.toLowerCase()};
}
function bounded(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>VAULT_BYTES)throw Error('Vault project exceeds 160 KiB');
 return text;
}
export function serializeVault({master,micro,lettering,settings:options}){
 return bounded(JSON.stringify({format:'goreecloud-identity-vault',version:1,disposition:'draft-not-approved',
 master:JSON.parse(serializeProject(master)),micro:micro.length?JSON.parse(serializeProject(micro)):null,
 lettering:JSON.parse(serializeWordmark(lettering)),settings:settings(options)},null,2)+'\n');
}
export function parseVault(text){
 let d;bounded(text);try{d=JSON.parse(text);}catch{throw Error('Invalid vault JSON');}
 if(!fields(d,['format','version','disposition','master','micro','lettering','settings'])||d.format!=='goreecloud-identity-vault'||d.version!==1||d.disposition!=='draft-not-approved')throw Error('Unsupported vault format or disposition');
 const master=parseProject(JSON.stringify(d.master)),micro=d.micro===null?[]:parseProject(JSON.stringify(d.micro));
 if(d.micro!==null&&!micro.length)throw Error('Use null for an absent micro mark');
 return {master,micro,lettering:parseWordmark(JSON.stringify(d.lettering)),settings:settings(d.settings)};
}
