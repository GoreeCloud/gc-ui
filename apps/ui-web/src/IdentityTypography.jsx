import React,{useEffect,useState,useRef} from 'react';
import license from '../licenses/lato-OFL.txt?raw';
import {WORDMARK_DEFAULT,wordmarkSvg,serializeWordmark,parseWordmark} from './wordmark-model.mjs';
export default function IdentityTypography({shapes,download}){
 const [value,setValue]=useState(WORDMARK_DEFAULT),[status,setStatus]=useState('Draft lettering · not an approved identity'),[url,setUrl]=useState(null),[dark,setDark]=useState(false);
 const revision=useRef(0),ticket=useRef(0);
 const patch=p=>{revision.current++;setValue(v=>({...v,...p}));};
 let svg='',error='';
 try{svg=wordmarkSvg(value,shapes);}catch(e){error=e.message;}
 useEffect(()=>{if(!svg){setUrl(null);return;}const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));setUrl({svg,u});return()=>URL.revokeObjectURL(u);},[svg]);
 async function open(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const id=++ticket.current,r=revision.current;
  try{
   if(file.size>16384)throw Error('Wordmark file exceeds 16 KiB');
   const next=parseWordmark(await file.text());
   if(ticket.current!==id||revision.current!==r)return;
   revision.current++;setValue(next);setStatus('Lettering project opened. The symbol remains the current Foundry artwork.');
  }catch(err){if(ticket.current===id&&revision.current===r)setStatus(err.message);}
 }
 return <section className="identity-typography" aria-labelledby="typography-title">
 <div className="optics-head"><div><h2 id="typography-title">Identity Typography</h2><p className="muted">Outlined lettering and horizontal logo lockups · draft only</p></div><button className="action" disabled={!svg} onClick={()=>{download(new Blob([svg],{type:'image/svg+xml'}),'wordmark-candidate.svg');setStatus('Outlined SVG prepared. Review before approval.');}}>Export outlined SVG</button></div>
 <div className="typography-fields"><label className="typography-name">Wordmark<input value={value.text} maxLength={40} onChange={e=>patch({text:e.target.value})}/></label><label>Weight<select value={value.weight} onChange={e=>patch({weight:e.target.value})}><option value="regular">Regular</option><option value="bold">Bold</option></select></label><label>Tracking (‰ em)<input type="number" min="-20" max="100" step="1" value={value.tracking} onChange={e=>patch({tracking:e.target.value===''?'':Number(e.target.value)})}/></label><label>Lettering color<input type="color" value={value.color} onChange={e=>patch({color:e.target.value})}/></label><label>Composition<select value={value.layout} onChange={e=>patch({layout:e.target.value})}><option value="wordmark">Wordmark</option><option value="horizontal">Horizontal lockup</option></select></label></div>
 <div className="typography-preview" data-dark={dark}><div className="typography-preview-toolbar"><span>Lettering proof</span><button className="action" aria-pressed={dark} onClick={()=>setDark(v=>!v)}>{dark?'Light background':'Dark background'}</button></div>{svg&&url?.svg===svg?<img src={url.u} alt="Draft outlined logo preview"/>:<p>{error||'Preparing preview…'}</p>}</div>
 <div className="typography-files"><label className="file">Open project<input type="file" aria-label="Open lettering project" accept=".json,application/json" onChange={open}/></label><button className="action" disabled={!svg} onClick={()=>{download(new Blob([serializeWordmark(value)],{type:'application/json'}),'wordmark.gcwordmark.json');setStatus('Editable lettering settings saved separately.');}}>Save lettering project</button></div>
 <p aria-live="polite" className="muted optics-note">{error||status}</p><p className="muted optics-note">Lettering source: Lato, Łukasz Dziedzic, SIL Open Font License 1.1 (restricted Latin outline subset). Built-in pair kerning plus tracking; no complex-script shaping or optical kerning certification. The lettering project stores settings only; save the symbol separately in Foundry. Never shrink a wordmark into a launcher icon.</p><details className="typography-license"><summary>Lettering source license</summary><pre>{license}</pre></details></section>;
}
