import {serializeVault,parseVault} from './identity-vault.mjs';
export const LIBRARY_KEY='goreecloud.identity.library.v1';
export const LIBRARY_LIMIT=24,LIBRARY_BYTES=1024*1024;
export const emptyLibrary=()=>({format:'goreecloud-identity-library',version:1,entries:[]});
const fields=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function libraryName(name){
 if(typeof name!=='string'||!name.trim()||name.trim().length>80||/[\u0000-\u001f\u007f]/.test(name))throw Error('Enter a draft name of 1–80 characters');
 return name.trim();
}
function bounded(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>LIBRARY_BYTES)throw Error('Library exceeds 1 MiB');return text;}
export function parseLibrary(text){
 if(text===null)return emptyLibrary();
 bounded(text);let d;try{d=JSON.parse(text);}catch{throw Error('Invalid library JSON');}
 if(!fields(d,['format','version','entries'])||d.format!=='goreecloud-identity-library'||d.version!==1||!Array.isArray(d.entries)||d.entries.length>LIBRARY_LIMIT)throw Error('Unsupported library or entry limit exceeded');
 const ids=new Set();
 const entries=d.entries.map(e=>{
  if(!fields(e,['id','name','created','workspace'])||typeof e.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(e.id)||ids.has(e.id)||!Number.isSafeInteger(e.created)||e.created<0||e.created>8640000000000000)throw Error('Invalid library entry');
  ids.add(e.id);
  return {id:e.id,name:libraryName(e.name),created:e.created,workspace:JSON.parse(serializeVault(parseVault(JSON.stringify(e.workspace))))};
 });
 return {...emptyLibrary(),entries};
}
export function serializeLibrary(library){
 const text=bounded(JSON.stringify(library));
 return bounded(JSON.stringify(parseLibrary(text)));
}
export function addCheckpoint(library,{id,name,created,snapshot}){
 if(library.entries.length>=LIBRARY_LIMIT)throw Error('Library is full. Back up and remove a draft first.');
 const next={...library,entries:[{id,name:libraryName(name),created,workspace:JSON.parse(serializeVault(snapshot))},...library.entries]};
 return parseLibrary(serializeLibrary(next));
}
export function renameCheckpoint(library,id,name){
 if(!library.entries.some(e=>e.id===id))throw Error('Draft no longer exists');
 return parseLibrary(serializeLibrary({...library,entries:library.entries.map(e=>e.id===id?{...e,name:libraryName(name)}:e)}));
}
export function removeCheckpoint(library,id){
 if(!library.entries.some(e=>e.id===id))throw Error('Draft no longer exists');
 return {...library,entries:library.entries.filter(e=>e.id!==id)};
}
export function writeLibrary(storage,expected,next){
 if(storage.getItem(LIBRARY_KEY)!==expected)throw Error('Library changed in another tab. Refresh the library and retry.');
 const encoded=serializeLibrary(next);
 storage.setItem(LIBRARY_KEY,encoded);return encoded;
}
