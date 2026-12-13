import React,{useState,useRef,useEffect} from 'react';
import IdentityLibrary from './IdentityLibrary.jsx';
import IdentityGovernance from './IdentityGovernance.jsx';
import IdentityCollection from './IdentityCollection.jsx';
import {serializeVault,parseVault,VAULT_BYTES} from './identity-vault.mjs';
export default function IdentityVault({snapshot,download,onReplace,onRecover,hasRecovery,disabled}){
 const [pending,setPending]=useState(null),[status,setStatus]=useState('Local draft workspace · no cloud sync'),[reading,setReading]=useState(false);
 const ticket=useRef(0),confirmation=useRef(null);
 useEffect(()=>{if(pending)confirmation.current?.focus();},[pending]);
 async function open(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const id=++ticket.current;setPending(null);setReading(true);
  try{
   if(file.size>VAULT_BYTES)throw Error('Vault project exceeds 160 KiB');
   const next=parseVault(await file.text());
   if(id!==ticket.current)return;
   setPending({name:file.name,data:next});setStatus('Validated draft ready to open. Current workspace is unchanged.');
  }catch(e){if(id===ticket.current)setStatus(e.message);}
  finally{if(id===ticket.current)setReading(false);}
 }
 function save(){
  try{download(new Blob([serializeVault(snapshot)],{type:'application/json'}),'identity-workspace.gcvault.json');setStatus('Combined draft prepared for local download.');}
  catch(e){setStatus('Cannot save: '+e.message);}
 }
 return <section className="identity-vault" aria-labelledby="vault-title">
 <div className="optics-head"><div><h2 id="vault-title">Identity Vault</h2><p className="muted">One portable workspace · symbol, micro mark, lettering and export colors</p></div><button className="action vault-primary" disabled={disabled} onClick={save}>Save workspace</button></div>
 <div className="vault-summary"><span>Master <strong>{snapshot.master.length} layers</strong></span><span>Micro <strong>{snapshot.micro.length?snapshot.micro.length+' layers':'Not created'}</strong></span><span>Lettering <strong>{snapshot.lettering.text||'Empty'}</strong></span></div>
 <div className="vault-actions"><label className="file">Open workspace<input type="file" aria-label="Open workspace" accept=".json,application/json" onChange={open} disabled={disabled}/></label><button className="action" disabled={!hasRecovery||disabled||reading} onClick={()=>{if(onRecover()){setPending(null);setStatus('Previous workspace restored. Recover again to swap back.');}}}>Recover previous workspace</button></div>
 <IdentityLibrary snapshot={snapshot} download={download} disabled={disabled} onStage={(name,data)=>{ticket.current++;setReading(false);setPending({name,data});setStatus("Saved draft staged. Current workspace is unchanged.");}}/>
 <IdentityCollection download={download} disabled={disabled} onStage={(name,data)=>{ticket.current++;setReading(false);setPending({name,data});setStatus("Candidate staged. Current workspace is unchanged.");}}/>
 {pending&&<div className="vault-pending" ref={confirmation} tabIndex={-1}><h3>Ready to open</h3><p className="vault-filename">{pending.name}</p><p className="muted">{pending.data.master.length} master layers · {pending.data.micro.length} micro layers · {pending.data.lettering.text}</p><p className="muted">Opening replaces the current draft and resets individual edit histories. The current workspace is retained in one in-memory recovery slot.</p><div className="vault-actions"><button className="action vault-primary" disabled={disabled} onClick={()=>{if(onReplace(pending.data)){setPending(null);setStatus('Workspace opened. Previous draft available through Recover.');}}}>Open validated workspace</button><button className="action" onClick={()=>{setPending(null);setStatus('Open cancelled. Current workspace unchanged.');}}>Cancel open</button></div></div>}
 <p aria-live="polite" className="muted optics-note">{reading?'Reading workspace…':status}</p><p className="muted optics-note">Recovery is session-only and keeps one previous workspace. Save files before closing or replacing the recovery slot. Individual project files remain compatible. No automatic publication or approval.</p>
 <IdentityGovernance snapshot={snapshot} download={download} disabled={disabled}/>
 </section>;
}
