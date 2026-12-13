import React,{useState,useRef} from 'react';
import {geometry,serializeProject,parseProject,PROJECT_BYTES,normalize,validate,extent} from './foundry-model.mjs';
import {compileIconKit,rasterizeSvg} from './icon-compiler.mjs';
function Art({shapes,mono,size,label}){
 return <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label}>{shapes.map(s=>{
 const {tag,attrs}=geometry(s),props={...attrs,key:s.id,fill:mono?'#000000':s.color};
 if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
 return React.createElement(tag,props);
 })}</svg>;
}
export default function IdentityVariants({shapes,mono,download}){
 const [history,setHistory]=useState({past:[],present:[],future:[]}),[selection,setSelection]=useState(null),[busy,setBusy]=useState(false),[status,setStatus]=useState('No independent micro mark yet.'),[dark,setDark]=useState(false);
 const revision=useRef(0),ticket=useRef(0),running=useRef(false);
 const micro=history.present,selected=micro.find(s=>s.id===selection)||micro.at(-1);
 function commit(next){
  validate(next);revision.current++;
  setHistory(h=>({past:[...h.past,h.present].slice(-20),present:next,future:[]}));
 }
 function copy(){try{commit(parseProject(serializeProject(shapes)));setSelection(shapes.at(-1)?.id);setStatus('Copied master as an independent draft micro mark.');}catch(e){setStatus(e.message);}}
 function patch(values){if(!selected)return;try{commit(micro.map(s=>s.id===selected.id?normalize({...s,...values}):s));}catch(e){setStatus(e.message);}}
 function undo(){if(!history.past.length)return;revision.current++;setHistory(h=>({past:h.past.slice(0,-1),present:h.past.at(-1),future:[h.present,...h.future]}));}
 function redo(){if(!history.future.length)return;revision.current++;setHistory(h=>({past:[...h.past,h.present].slice(-20),present:h.future[0],future:h.future.slice(1)}));}
 async function open(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const id=++ticket.current,r=revision.current;
  try{if(file.size>PROJECT_BYTES)throw Error('Project exceeds 64 KiB');const next=parseProject(await file.text());
   if(ticket.current!==id||revision.current!==r)return;if(!next.length)throw Error('Micro mark must contain artwork');
   commit(next);setSelection(next.at(-1).id);setStatus('Independent micro project opened. Master unchanged.');
  }catch(e){if(ticket.current===id&&revision.current===r)setStatus(e.message);}
 }
 async function exportKit(){
  if(running.current||!micro.length||!shapes.length)return;
  running.current=true;setBusy(true);
  try{const bytes=await compileIconKit(shapes,mono,{micro,rasterize:rasterizeSvg,progress:n=>setStatus('Compiling variant kit · '+n+'px…')});
   download(new Blob([bytes],{type:'application/zip'}),'identity-variants-draft.zip');setStatus('Variant kit prepared. Micro artwork used only at 16, 24 and 32px. Draft only.');
  }catch(e){setStatus(e.message);}finally{running.current=false;setBusy(false);}
 }
 return <section className="identity-variants" aria-labelledby="variants-title">
 <div className="optics-head"><div><h2 id="variants-title">Identity Variants</h2><p className="muted">Independent micro mark · intended for 16–32px assets</p></div><button className="action" disabled={!shapes.length} onClick={copy}>{micro.length?'Replace micro from master':'Copy master to micro'}</button></div>
 <div className="variant-proof" data-dark={dark}><div className="variant-proof-head"><span>Actual-size comparison</span><button className="action" aria-pressed={dark} onClick={()=>setDark(v=>!v)}>{dark?'Light background':'Dark background'}</button></div>
 {[['Current master',shapes],['Micro draft',micro]].map(([label,layers])=><div className="variant-proof-row" key={label}><span>{label}</span><div>{[16,24,32,64].map(n=><div key={n}><Art shapes={layers} mono={mono} size={n} label={label+' '+n+'px'}/><small>{n}px</small></div>)}</div></div>)}</div>
 <div className="variant-history"><button className="action" disabled={!history.past.length} onClick={undo}>Undo micro</button><button className="action" disabled={!history.future.length} onClick={redo}>Redo micro</button></div>
 {selected&&<div className="variant-editor"><div className="variant-artboard"><Art shapes={micro} mono={mono} size={160} label="Editable micro artwork"/></div><div className="variant-fields"><label>Micro layer<select value={selected.id} onChange={e=>setSelection(Number(e.target.value))}>{micro.map((s,i)=><option key={s.id} value={s.id}>{i+1} · {s.kind}</option>)}</select></label><label>Size <output>{selected.size}</output><input type="range" min="8" max="100" step="1" value={selected.size} onChange={e=>patch({size:Number(e.target.value)})}/></label><div className="variant-position">{['x','y'].map(axis=><label key={axis}>{axis.toUpperCase()} position <output>{Number(selected[axis].toFixed(2))}</output><input type="range" min={extent(selected)} max={100-extent(selected)} step="any" value={selected[axis]} onChange={e=>patch({[axis]:Number(e.target.value)})}/></label>)}</div><label>Fill<input type="color" value={selected.color} onChange={e=>patch({color:e.target.value})}/></label><button className="action" disabled={micro.length===1} onClick={()=>commit(micro.filter(s=>s.id!==selected.id))}>Remove micro layer</button></div></div>}
 <div className="variant-files"><label className="file">Open micro project<input type="file" aria-label="Open micro project" accept=".json,application/json" onChange={open}/></label><button className="action" disabled={!micro.length} onClick={()=>{download(new Blob([serializeProject(micro)],{type:'application/json'}),'identity-micro.gcidentity.json');setStatus('Independent micro project prepared.');}}>Save micro project</button><button className="action" disabled={!micro.length||!shapes.length||busy} onClick={exportKit}>Export variant kit</button></div>
 <p aria-live="polite" className="muted optics-note">{status}</p><p className="muted optics-note">The optional general/web variant kit uses the micro draft at 16, 24 and 32px (including 16/32px ICO entries). Other sizes use the current master. Standard and native exports are unchanged. Review semantic consistency and small-size recognition before approval.</p></section>;
}
