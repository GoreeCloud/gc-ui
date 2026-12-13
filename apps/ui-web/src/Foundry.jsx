import React,{useState,useRef} from 'react';
import {KINDS,LIMIT,COLORS,INITIAL,normalize,geometry,serializeSvg,moveLayer,extent,serializeProject,parseProject,PROJECT_BYTES} from './foundry-model.mjs';
import './foundry.css';
const names={rect:'Rounded square',circle:'Circle',diamond:'Diamond',ring:'Ring',triangle:'Triangle',hexagon:'Hexagon'};
function Shape({shape,mono=false}){
 const {tag,attrs}=geometry(shape);
 const props={...attrs,fill:mono?'#000000':shape.color};
 if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
 return React.createElement(tag,props);
}
function download(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function Foundry(){
 const [history,setHistory]=useState({past:[],present:INITIAL,future:[]}),[selection,setSelection]=useState(2),[guides,setGuides]=useState(true),[mono,setMono]=useState(false),[status,setStatus]=useState('Draft geometry · not an approved identity'),[pngSize,setPngSize]=useState('256'),[busy,setBusy]=useState(false);
 const nextId=useRef(3),editRevision=useRef(0),importRevision=useRef(0),shapes=history.present,selected=shapes.find(s=>s.id===selection)||shapes.at(-1);
 function change(next){
  if(next===shapes||JSON.stringify(next)===JSON.stringify(shapes))return;
  editRevision.current++;setHistory({past:[...history.past,shapes].slice(-50),present:next,future:[]});
 }
 function allocateId(){
  const used=new Set(shapes.map(s=>s.id));
  while(used.has(nextId.current)||nextId.current>1e9){nextId.current=nextId.current>1e9?1:nextId.current+1;}
  return nextId.current++;
 }
 function add(kind){
  if(shapes.length>=LIMIT)return;
  const id=allocateId();
  change([...shapes,{id,kind,x:50,y:50,size:36,color:COLORS[shapes.length%COLORS.length]}]);setSelection(id);
 }
 function patch(values){if(!selected)return;change(shapes.map(s=>s.id===selected.id?normalize({...s,...values}):s));}
 function duplicate(){if(!selected||shapes.length>=LIMIT)return;const id=allocateId();change([...shapes,normalize({...selected,id,x:selected.x+5,y:selected.y+5})]);setSelection(id);}
 function undo(){if(history.past.length){editRevision.current++;setHistory({past:history.past.slice(0,-1),present:history.past.at(-1),future:[shapes,...history.future]});}}
 function redo(){if(history.future.length){editRevision.current++;setHistory({past:[...history.past,shapes].slice(-50),present:history.future[0],future:history.future.slice(1)});}}
 function saveProject(){try{download(new Blob([serializeProject(shapes)],{type:'application/json'}),'identity-project.gcidentity.json');setStatus('Editable project prepared for local download.');}catch(e){setStatus(e.message);}}
 async function openProject(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const ticket=++importRevision.current,revision=editRevision.current;
  try{
   if(file.size>PROJECT_BYTES)throw Error('Project exceeds 64 KiB');
   const layers=parseProject(await file.text());
   if(ticket!==importRevision.current)return;
   if(revision!==editRevision.current)throw Error('Artwork changed while reading; open the project again.');
   // The current draft remains available through Undo. IDs cannot collide.
   setHistory(h=>({past:[...h.past,h.present].slice(-50),present:layers,future:[]}));
   editRevision.current++;
   nextId.current=Math.max(0,...layers.map(s=>s.id))+1;
   if(nextId.current>1e9)nextId.current=1;
   setSelection(layers.at(-1)?.id??0);setStatus('Project opened. Previous artwork is available through Undo.');
  }catch(err){if(ticket===importRevision.current)setStatus('Project not opened: '+err.message);}
 }
 function svgExport(){try{download(new Blob([serializeSvg(shapes,mono)],{type:'image/svg+xml'}),'identity-candidate.svg');setStatus('Draft SVG prepared for local download.');}catch(e){setStatus(e.message);}}
 async function pngExport(){
  setBusy(true);let url;
  try{
   url=URL.createObjectURL(new Blob([serializeSvg(shapes,mono)],{type:'image/svg+xml'}));
   const img=new Image();img.src=url;await img.decode();
   const n=Number(pngSize),canvas=document.createElement('canvas');canvas.width=n;canvas.height=n;
   canvas.getContext('2d').drawImage(img,0,0,n,n);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNG encoding failed.');
   download(blob,'identity-candidate-'+n+'.png');setStatus('Draft '+n+'px PNG prepared for local download.');
  }catch(e){setStatus(e.message);}finally{if(url)URL.revokeObjectURL(url);setBusy(false);}
 }
 const bound=selected?extent(selected):0;
 const index=selected?shapes.findIndex(s=>s.id===selected.id):-1;
 return <div className="foundry">
 <div className="foundry-project"><div><strong>Draft project</strong><small>Editable layers · local file</small></div><label className="file">Open project<input type="file" aria-label="Open editable project" accept=".json,application/json" onChange={openProject}/></label><button className="action" onClick={saveProject}>Save project</button></div><div className="foundry-toolbar"><div className="foundry-add" aria-label="Add shape">{KINDS.map(k=><button className="action" key={k} onClick={()=>add(k)} disabled={shapes.length>=LIMIT}>+ {names[k]}</button>)}</div><div className="foundry-history"><button className="action" onClick={undo} disabled={!history.past.length}>Undo</button><button className="action" onClick={redo} disabled={!history.future.length}>Redo</button><button className="action" onClick={()=>change([])} disabled={!shapes.length}>Clear</button></div></div>
 <div className="foundry-layout"><section className="foundry-canvas" aria-label="Vector artboard"><div className="foundry-stage"><svg viewBox="0 0 100 100" role="img" aria-label="Current draft vector artwork">{shapes.map(s=><Shape key={s.id} shape={s} mono={mono}/>)}{guides&&<g fill="none" stroke="#8493a8" strokeWidth=".25" strokeDasharray="1.5 1" aria-hidden="true"><rect x="12" y="12" width="76" height="76"/><path d="M50 0V100M0 50H100"/>{selected&&<rect x={selected.x-bound} y={selected.y-bound} width={2*bound} height={2*bound} stroke="#526bd1" strokeWidth=".5" strokeDasharray="none"/>}</g>}</svg></div><div className="foundry-view"><label className="toggle"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Guides</label><label className="toggle"><input type="checkbox" checked={mono} onChange={e=>setMono(e.target.checked)}/> Monochrome</label><span>100 × 100 units</span><a className="foundry-jump" href="#foundry-layers-title" onClick={e=>{e.preventDefault();const t=document.getElementById("foundry-layers-title");t.focus();t.scrollIntoView({block:"start"});}}>Edit layers</a></div><div className="foundry-sizes" aria-label="Actual-size previews">{[16,24,32,48,64].map(n=><div key={n}><svg width={n} height={n} viewBox="0 0 100 100" aria-hidden="true">{shapes.map(s=><Shape key={s.id} shape={s} mono={mono}/>)}</svg><small>{n}px</small></div>)}</div></section>
 <aside className="foundry-inspector" aria-label="Layer inspector"><h2 id="foundry-layers-title" tabIndex="-1">Layers</h2><p className="muted">{shapes.length} / {LIMIT} · topmost first</p><div className="foundry-layers">{[...shapes].reverse().map(s=><button key={s.id} className="foundry-layer" aria-pressed={s.id===selected?.id} onClick={()=>setSelection(s.id)}><svg width="22" height="22" viewBox="0 0 100 100" aria-hidden="true"><Shape shape={normalize({...s,x:50,y:50,size:84})}/></svg><span>{names[s.kind]} {s.id}</span></button>)}</div>
 {selected&&<><div className="foundry-layer-actions"><button className="action" disabled={index===shapes.length-1} onClick={()=>change(moveLayer(shapes,selected.id,1))}>Raise</button><button className="action" disabled={index===0} onClick={()=>change(moveLayer(shapes,selected.id,-1))}>Lower</button><button className="action" disabled={shapes.length>=LIMIT} onClick={duplicate}>Duplicate</button><button className="action" onClick={()=>change(shapes.filter(s=>s.id!==selected.id))}>Delete</button></div><h2>Geometry</h2><p className="muted foundry-safe">{selected.x-bound<12||selected.y-bound<12||selected.x+bound>88||selected.y+bound>88?"Layer extends beyond the reference safe area.":"Layer bounds fit within the reference safe area."}</p><div className="geometry-fields">{[['x','Center X'],['y','Center Y'],['size','Size']].map(([key,label])=><label key={key}>{label}<input type="number" step={key==='size'?1:.5} min={key==='size'?8:bound} max={key==='size'?100:100-bound} value={selected[key]} onChange={e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))patch({[key]:e.target.valueAsNumber});}}/></label>)}</div><div className="foundry-transform"><label>Rotation (°)<input type="number" min="0" max="359" step="1" value={selected.angle??0} onChange={e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))patch({angle:e.target.valueAsNumber});}}/></label><button className="action" onClick={()=>patch({angle:(selected.angle??0)+45})}>Rotate 45°</button><button className="action" onClick={()=>patch({x:50,y:50})}>Center layer</button></div><label className="foundry-color">Solid fill<input type="color" value={selected.color} onChange={e=>patch({color:e.target.value})}/></label><div className="foundry-palette">{COLORS.map(c=><button key={c} className="action" onClick={()=>patch({color:c})} aria-label={'Set fill '+c}><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="1" y="1" width="20" height="20" rx="5" fill={c} stroke="#8493a8"/></svg></button>)}</div></>}
 </aside></div>
 <div className="foundry-export"><div><h2>Export candidate</h2><p className="muted">Transparent background · solid vector geometry · no guides in output</p></div><button className="action" disabled={!shapes.length} onClick={svgExport}>Export SVG</button><label>PNG size<select value={pngSize} onChange={e=>setPngSize(e.target.value)}>{[64,128,256,512,1024].map(n=><option key={n} value={n}>{n}px</option>)}</select></label><button className="action" disabled={!shapes.length||busy} onClick={pngExport}>Export PNG</button></div>
 <p role="status" className="muted">{status}</p><p className="muted">Project files preserve editable geometry; save before closing. Ring openings are transparent within the ring layer; they do not cut other layers. Source checks and professional visual approval remain separate.</p></div>;
}
