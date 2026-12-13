import React,{useEffect,useState,useRef} from 'react';
import {LIBRARY_KEY,LIBRARY_LIMIT,LIBRARY_BYTES,emptyLibrary,parseLibrary,serializeLibrary,addCheckpoint,renameCheckpoint,removeCheckpoint,writeLibrary} from './identity-library.mjs';
import {parseVault,serializeVault} from './identity-vault.mjs';
export default function IdentityLibrary({snapshot,download,onStage,disabled}){
 const [library,setLibrary]=useState(emptyLibrary),[name,setName]=useState(''),[selected,setSelected]=useState(''),[rename,setRename]=useState(''),[deleting,setDeleting]=useState(false),[incoming,setIncoming]=useState(null),[status,setStatus]=useState(''),[ready,setReady]=useState(false);
 const raw=useRef(null),ticket=useRef(0);
 const entry=library.entries.find(e=>e.id===selected);
 function refresh(){
  ticket.current++;
  try{const stored=localStorage.getItem(LIBRARY_KEY),parsed=parseLibrary(stored);raw.current=stored;setLibrary(parsed);setSelected("");setRename("");setReady(true);setStatus('Local library loaded.');}
  catch(e){setReady(false);setStatus('Library unavailable: '+e.message+'. Existing storage was not overwritten.');}
  setDeleting(false);setIncoming(null);
 }
 useEffect(()=>{refresh();const listener=e=>{if(e.key===LIBRARY_KEY||e.key===null)refresh();};window.addEventListener('storage',listener);return()=>window.removeEventListener('storage',listener);},[]);
 function persist(next,message){
  try{raw.current=writeLibrary(localStorage,raw.current,next);setLibrary(next);setStatus(message);setDeleting(false);return true;}
  catch(e){setStatus('Not saved: '+e.message);return false;}
 }
 function checkpoint(){
  try{
   const id=crypto.randomUUID(),next=addCheckpoint(library,{id,name,created:Date.now(),snapshot});
   if(persist(next,'Named draft saved in this browser.')){setName('');setSelected(id);setRename(next.entries[0].name);}
  }catch(e){setStatus(e.message);}
 }
 async function importBackup(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const id=++ticket.current;setIncoming(null);
  try{if(file.size>LIBRARY_BYTES)throw Error('Library exceeds 1 MiB');const next=parseLibrary(await file.text());if(id===ticket.current){setIncoming(next);setStatus('Backup validated. Nothing has been replaced.');}}
  catch(err){if(id===ticket.current)setStatus(err.message);}
 }
 return <section className="identity-library" aria-labelledby="library-title">
 <div className="optics-head"><div><h2 id="library-title">Identity Library</h2><p className="muted">Named local checkpoints · {library.entries.length}/{LIBRARY_LIMIT} drafts</p></div><button className="action" onClick={refresh}>Refresh library</button></div>
 <div className="library-add"><label>Draft name<input maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Name this checkpoint"/></label><button className="action vault-primary" disabled={!ready||disabled||!name.trim()||library.entries.length>=LIBRARY_LIMIT} onClick={checkpoint}>Save checkpoint</button></div>
 <div className="library-list" aria-label="Saved identity drafts">{library.entries.length?library.entries.map(e=><button className="library-row" key={e.id} aria-pressed={selected===e.id} onClick={()=>{setSelected(e.id);setRename(e.name);setDeleting(false);}}><span className="library-row-name">{e.name}</span><small>{e.workspace.master.layers.length} master · {e.workspace.micro?.layers.length??0} micro · {e.workspace.lettering.lettering.text}</small><small>{new Date(e.created).toLocaleString()}</small></button>):<p className="muted">No saved drafts. Create a named checkpoint from the current workspace.</p>}</div>
 {entry&&<div className="library-entry"><div className="library-add"><label>Rename selected draft<input maxLength={80} value={rename} onChange={e=>setRename(e.target.value)}/></label><button className="action" disabled={!ready||!rename.trim()} onClick={()=>{try{persist(renameCheckpoint(library,entry.id,rename),'Draft renamed. Artwork unchanged.');}catch(e){setStatus(e.message);}}}>Rename draft</button></div><div className="vault-actions"><button className="action vault-primary" disabled={disabled||!ready} onClick={()=>onStage(entry.name,parseVault(JSON.stringify(entry.workspace)))}>Stage saved draft</button><button className="action" onClick={()=>download(new Blob([serializeVault(parseVault(JSON.stringify(entry.workspace)))],{type:'application/json'}),'identity-checkpoint.gcvault.json')}>Download draft</button><button className="action" disabled={!ready} onClick={()=>setDeleting(true)}>Remove draft</button></div>{deleting&&<div className="library-confirm"><p>Remove “{entry.name}” from this browser library? Download a copy first if needed.</p><div className="vault-actions"><button className="action" onClick={()=>{try{if(persist(removeCheckpoint(library,entry.id),'Saved draft removed. Current workspace unchanged.'))setSelected('');}catch(e){setStatus(e.message);}}}>Confirm removal</button><button className="action" onClick={()=>setDeleting(false)}>Cancel removal</button></div></div>}</div>}
 <div className="vault-actions"><button className="action" disabled={!ready} onClick={()=>{try{download(new Blob([serializeLibrary(library)],{type:'application/json'}),'identity-library-backup.gclibrary.json');setStatus('Library backup prepared for download.');}catch(e){setStatus(e.message);}}}>Download library backup</button><label className="file">Open library backup<input type="file" aria-label="Open library backup" accept=".json,application/json" onChange={importBackup} disabled={!ready}/></label></div>
 {incoming&&<div className="library-confirm"><p>Validated backup: {incoming.entries.length} drafts. Restoring replaces the entire local library, not the current workspace. Download the existing library first.</p><div className="vault-actions"><button className="action" disabled={!ready} onClick={()=>{if(persist(incoming,'Library restored from backup.')){setIncoming(null);setSelected('');}}}>Replace library</button><button className="action" onClick={()=>setIncoming(null)}>Cancel restore</button></div></div>}
 <p aria-live="polite" className="muted optics-note">{status}</p><p className="muted optics-note">Stored only in this browser and site origin, up to 24 drafts and 1 MiB. Browser clearing, private browsing or storage limits can remove data. Keep downloaded backups. Not cloud sync or approval.</p>
 </section>;
}
