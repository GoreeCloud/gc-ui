import React,{useEffect,useState,useRef} from 'react';
import {buildPreview,inspectPreview,PREVIEW_PROFILES} from './identity-preview.mjs';
const pct=n=>n===null?'—':n.toFixed(1)+'%';
function useSvgUrl(svg){
 const [image,setImage]=useState(null);
 useEffect(()=>{if(!svg){setImage(null);return;}const next=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));setImage({svg,url:next});return()=>URL.revokeObjectURL(next);},[svg]);
 return image?.svg===svg?image?.url:'';
}
export default function IdentityPreview({shapes,mono,androidBackground,appleBackground}){
 const [profile,setProfile]=useState('android'),[mask,setMask]=useState('circle'),[surface,setSurface]=useState('#ffffff'),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const running=useRef(false),background=profile==='android'?androidBackground:profile==='apple'?appleBackground:surface;
 const preview=shapes.length?buildPreview(shapes,{profile,mask,background,mono}):null;
 const url=useSvgUrl(preview?.composite);
 const key=preview?.composite;
 const current=result?.key===key?result?.rows:null;
 async function inspect(){
  if(!preview||running.current)return;
  running.current=true;setBusy(true);setError('');
  try{setResult({key,rows:await inspectPreview(preview,background)});}catch(e){setError(e.message);}finally{running.current=false;setBusy(false);}
 }
 return <section className="identity-preview" aria-labelledby="preview-title">
 <div className="optics-head"><div><h2 id="preview-title">Identity Preview</h2><p className="muted">Compiler-fitted artwork · illustrative platform masks</p></div><button className="action" disabled={!preview||busy} onClick={inspect}>{busy?'Inspecting…':'Inspect fitted artwork'}</button></div>
 <div className="identity-preview-controls"><label>Preview platform<select aria-label="Preview platform" value={profile} onChange={e=>{setProfile(e.target.value);setMask(PREVIEW_PROFILES[e.target.value].masks[0]);}}>{Object.entries(PREVIEW_PROFILES).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label><label>Preview mask<select aria-label="Preview mask" value={mask} onChange={e=>setMask(e.target.value)}>{PREVIEW_PROFILES[profile].masks.map(m=><option key={m} value={m}>{m[0].toUpperCase()+m.slice(1)}</option>)}</select></label>{profile==='general'||profile==='windows'?<label>Sample background<select value={surface} onChange={e=>setSurface(e.target.value)}><option value="#ffffff">Light</option><option value="#18233d">Dark</option><option value="#808080">Neutral</option></select></label>:<p className="muted">Background follows the corresponding export setting.</p>}</div>
 <div className="identity-preview-strip">{[16,24,32,64,128].map(n=><div key={n}>{url?<img src={url} width={n} height={n} alt="" draggable="false"/>:<span className="muted">—</span>}<small>{n}px</small></div>)}</div>
 {current?<><div className="optics-results"><table><thead><tr><th scope="col">Size</th><th scope="col">Coverage</th><th scope="col">Low contrast</th><th scope="col">Mask loss</th></tr></thead><tbody>{current.map(r=><tr key={r.size}><th scope="row">{r.size}px</th><td>{pct(r.coverage)}</td><td>{pct(r.lowContrast)}</td><td>{pct(r.maskLoss)}</td></tr>)}</tbody></table></div><p className="muted optics-note">Mask loss estimates the relative alpha coverage removed by the illustrative mask, compared with the same unmasked viewport. Background paint is excluded from measurements.</p></>:<p className="muted optics-note">{result?'Preview changed. Inspect again for current evidence.':'Inspect fitted artwork to compare raster evidence.'}</p>}
 <p className="muted optics-note">Android uses an illustrative central 72dp viewport of the 108dp adaptive layer. Apple and Windows use compiler fitting. The simulated masks, raster sizes and backgrounds do not reproduce native launcher or shell behavior.</p><p aria-live="polite" className="muted optics-status">{error||(current?'Fitted inspection complete. Human review required.':'')}</p></section>;
}
