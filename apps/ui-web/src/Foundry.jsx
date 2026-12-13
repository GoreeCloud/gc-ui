import React,{useState,useRef} from 'react';
import {KINDS,LIMIT,COLORS,INITIAL,normalize,geometry,serializeSvg,moveLayer,extent,serializeProject,parseProject,PROJECT_BYTES,placeLayer,alignLayer,shapeDetail,apertureLimit,subtractCircleAbove,validate,selectionBounds,translateSelection,alignSelection,distributeSelection,transformSelection} from './foundry-model.mjs';
import './foundry.css';
import IdentityOptics from './IdentityOptics.jsx';
import IdentityPreview from './IdentityPreview.jsx';
import IdentityRefinement from './IdentityRefinement.jsx';
import IdentityTypography from './IdentityTypography.jsx';
import IdentityVariants from './IdentityVariants.jsx';
import IdentityVault from './IdentityVault.jsx';
import {WORDMARK_DEFAULT} from './wordmark-model.mjs';
import {compileWindowsKit} from './windows-icon-compiler.mjs';
import {compileAppleKit,rasterizeOpaque} from './apple-icon-compiler.mjs';
import {compileAndroidKit} from './android-icon-compiler.mjs';
import {compileIconKit,rasterizeSvg,ICON_SIZES,ICO_SIZES} from './icon-compiler.mjs';
const names={rect:'Rounded square',circle:'Circle',diamond:'Diamond',ring:'Ring',triangle:'Triangle',hexagon:'Hexagon',curve:'Bézier curve'};
function Shape({shape,mono=false,onPointerDown}){
 const {tag,attrs}=geometry(shape);
 const props={...attrs,fill:mono?'#000000':shape.color,onPointerDown};
 if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
 return React.createElement(tag,props);
}
function download(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function Foundry(){
 const [history,setHistory]=useState({past:[],present:INITIAL,future:[]}),[selection,setSelection]=useState(2),[guides,setGuides]=useState(true),[mono,setMono]=useState(false),[status,setStatus]=useState('Draft geometry · not an approved identity'),[pngSize,setPngSize]=useState('256'),[busy,setBusy]=useState(false);
 const [lettering,setLettering]=useState(WORDMARK_DEFAULT),[microHistory,setMicroHistory]=useState({past:[],present:[],future:[]});
 const [vaultEpoch,setVaultEpoch]=useState(0),[recovery,setRecovery]=useState(null);
 const vaultEpochRef=useRef(0);
 const [exportProfile,setExportProfile]=useState("general");
 const [appleBackground,setAppleBackground]=useState("#18233d");
 const [androidBackground,setAndroidBackground]=useState("#18233d");
 const [groupScale,setGroupScale]=useState("100"),[groupRotation,setGroupRotation]=useState("0");
 const [multi,setMulti]=useState(false),[groupIds,setGroupIds]=useState([]);
 const [snap,setSnap]=useState(false),[dragPreview,setDragPreview]=useState(null);
 const canvasRef=useRef(null),dragRef=useRef(null);
 const nextId=useRef(3),editRevision=useRef(0),importRevision=useRef(0),shapes=history.present,visible=dragPreview??shapes;
 const snapshot={master:shapes,micro:microHistory.present,lettering,settings:{mono,androidBackground,appleBackground}};
 // Old asynchronous child imports cannot write into a newly opened workspace.
 const guardedLettering=next=>{if(vaultEpochRef.current===vaultEpoch)setLettering(next);};
 const guardedMicro=next=>{if(vaultEpochRef.current===vaultEpoch)setMicroHistory(next);};
 function replaceWorkspace(next){
  if(dragRef.current||busy)return false;
  setRecovery(snapshot);
  editRevision.current++;importRevision.current++;vaultEpochRef.current++;setVaultEpoch(vaultEpochRef.current);
  setHistory({past:[],present:next.master,future:[]});setMicroHistory({past:[],present:next.micro,future:[]});setLettering(next.lettering);
  setMono(next.settings.mono);setAndroidBackground(next.settings.androidBackground);setAppleBackground(next.settings.appleBackground);
  nextId.current=Math.max(0,...next.master.map(s=>s.id))+1;if(nextId.current>1e9)nextId.current=1;
  selectOnly(next.master.at(-1)?.id??0);setMulti(false);
  setStatus('Combined draft workspace restored. Previous workspace is available in Identity Vault.');
  return true;
 }
 const chosenIds=multi?groupIds.filter(id=>visible.some(s=>s.id===id)):[];
 const selected=visible.find(s=>s.id===selection&&(!chosenIds.length||chosenIds.includes(s.id)))||visible.find(s=>s.id===chosenIds.at(-1))||visible.at(-1);
 const activeIds=chosenIds.length?chosenIds:selected?[selected.id]:[];
 const grouped=activeIds.length>1;
 const mixedFill=grouped&&new Set(visible.filter(s=>activeIds.includes(s.id)).map(s=>s.color.toLowerCase())).size>1;
 const groupBounds=grouped?selectionBounds(visible,activeIds):null;
 function selectOnly(id){setSelection(id);setGroupIds([id]);}
 function toggleLayer(id){
  if(dragRef.current)return;
  if(!multi){selectOnly(id);return;}
  if(activeIds.includes(id)){if(activeIds.length>1){const next=activeIds.filter(x=>x!==id);setGroupIds(next);setSelection(next.at(-1));}}
  else{setGroupIds([...activeIds,id]);setSelection(id);}
 }
 function change(next){
  if(dragRef.current)return;
  if(next===shapes||JSON.stringify(next)===JSON.stringify(shapes))return;
  editRevision.current++;setHistory({past:[...history.past,shapes].slice(-50),present:next,future:[]});
 }
 function canvasPoint(e){
  const svg=canvasRef.current, matrix=svg?.getScreenCTM();
  if(!matrix)return null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  return {x:p.x,y:p.y};
 }
 function beginDrag(e,shape){
  if(e.button!==0||dragRef.current||!e.isPrimary)return;
  const p=canvasPoint(e);if(!p)return;
  e.preventDefault();e.stopPropagation();
  canvasRef.current.focus({preventScroll:true});
  canvasRef.current.setPointerCapture(e.pointerId);
  const ids=multi&&activeIds.includes(shape.id)?activeIds:[shape.id];
  if(ids.length===1)selectOnly(shape.id);else setSelection(shape.id);
  // Invalidate outstanding asynchronous project imports as soon as a gesture begins.
  editRevision.current++;
  dragRef.current={pointer:e.pointerId,shape,ids,start:p,base:shapes,next:shapes,snap};
 }
 function dragMove(e){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;
  const p=canvasPoint(e);if(!p)return;
  const dx=p.x-d.start.x,dy=p.y-d.start.y;
  if(Math.abs(dx)+Math.abs(dy)<.3&&d.next===d.base)return;
  d.next=d.ids.length>1?translateSelection(d.base,d.ids,dx,dy,{snap:d.snap&&!e.altKey,anchorId:d.shape.id}):d.base.map(s=>s.id===d.shape.id?placeLayer(d.shape,d.shape.x+dx,d.shape.y+dy,{snap:d.snap&&!e.altKey}):s);setDragPreview(d.next);
 }
 function finishDrag(e,cancel=false){
  const d=dragRef.current;if(!d||d.pointer!==e.pointerId)return;
  dragRef.current=null;setDragPreview(null);
  if(canvasRef.current?.hasPointerCapture(e.pointerId))canvasRef.current.releasePointerCapture(e.pointerId);
  if(!cancel&&JSON.stringify(d.base)!==JSON.stringify(d.next)){
   editRevision.current++;
   setHistory(h=>h.present===d.base?{past:[...h.past,h.present].slice(-50),present:d.next,future:[]}:h);
   setStatus(d.ids.length>1?'Selection moved as one undoable edit.':'Layer moved. Undo restores its previous position.');
  }
 }
 function moveSelected(dx,dy){
  if(!selected||dragRef.current)return;
  if(grouped){change(translateSelection(shapes,activeIds,dx,dy));return;}
  const next=placeLayer(selected,selected.x+dx,selected.y+dy);
  change(shapes.map(s=>s.id===next.id?next:s));
 }
 function canvasKey(e){
  if(e.key==='Escape'&&dragRef.current){e.preventDefault();finishDrag({pointerId:dragRef.current.pointer},true);return;}
  const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const v=vectors[e.key];if(!v||!selected||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();const step=e.shiftKey?5:1;moveSelected(v[0]*step,v[1]*step);
 }
 function transformGroup(scale,rotation){
  if(dragRef.current||!grouped)return;
  try{const next=transformSelection(shapes,activeIds,{scale,rotation});change(next);setStatus('Selection transformed. Undo restores the previous geometry.');}
  catch(e){setStatus(e.message);}
 }
 function align(axis,edge){
  if(!selected||dragRef.current)return;
  if(grouped){change(alignSelection(shapes,activeIds,axis,edge));return;}
  const next=alignLayer(selected,axis,edge);change(shapes.map(s=>s.id===next.id?next:s));
 }
 function allocateId(){
  const used=new Set(shapes.map(s=>s.id));
  while(used.has(nextId.current)||nextId.current>1e9){nextId.current=nextId.current>1e9?1:nextId.current+1;}
  return nextId.current++;
 }
 function add(kind){
  if(dragRef.current||shapes.length>=LIMIT)return;
  const id=allocateId();
  change([...shapes,{id,kind,x:50,y:50,size:36,color:COLORS[shapes.length%COLORS.length]}]);selectOnly(id);
 }
 function patch(values){if(!selected)return;change(shapes.map(s=>s.id===selected.id?normalize({...s,...values}):s));}
 function duplicate(){if(dragRef.current||!selected||shapes.length>=LIMIT)return;const id=allocateId();change([...shapes,normalize({...selected,id,x:selected.x+5,y:selected.y+5})]);selectOnly(id);}
 function undo(){if(dragRef.current)return;if(history.past.length){editRevision.current++;setHistory({past:history.past.slice(0,-1),present:history.past.at(-1),future:[shapes,...history.future]});}}
 function redo(){if(dragRef.current)return;if(history.future.length){editRevision.current++;setHistory({past:[...history.past,shapes].slice(-50),present:history.future[0],future:history.future.slice(1)});}}
 function saveProject(){if(dragRef.current)return;try{download(new Blob([serializeProject(shapes)],{type:'application/json'}),'identity-project.gcidentity.json');setStatus('Editable project prepared for local download.');}catch(e){setStatus(e.message);}}
 async function openProject(e){
  const file=e.target.files?.[0];e.target.value='';if(!file||dragRef.current)return;
  const ticket=++importRevision.current,revision=editRevision.current;
  try{
   if(file.size>PROJECT_BYTES)throw Error('Project exceeds 64 KiB');
   const layers=parseProject(await file.text());
   if(ticket!==importRevision.current)return;
   if(dragRef.current||revision!==editRevision.current)throw Error('Artwork changed while reading; open the project again.');
   // The current draft remains available through Undo. IDs cannot collide.
   setHistory(h=>({past:[...h.past,h.present].slice(-50),present:layers,future:[]}));
   editRevision.current++;
   nextId.current=Math.max(0,...layers.map(s=>s.id))+1;
   if(nextId.current>1e9)nextId.current=1;
   selectOnly(layers.at(-1)?.id??0);setStatus('Project opened. Previous artwork is available through Undo.');
  }catch(err){if(ticket===importRevision.current)setStatus('Project not opened: '+err.message);}
 }
 async function exportKit(){
  if(dragRef.current||busy)return;
  setBusy(true);
  try{
   const bytes=await compileIconKit(shapes,mono,{rasterize:rasterizeSvg,progress:size=>setStatus('Compiling draft '+size+'px PNG…')});
   download(new Blob([bytes],{type:'application/zip'}),'identity-candidate-kit.zip');
   setStatus('Draft icon kit prepared for local download. No approval or publication.');
  }catch(e){setStatus(e.message);}finally{setBusy(false);}
 }
 async function exportAndroid(){
  if(dragRef.current||busy)return;
  setBusy(true);
  try{
   const bytes=await compileAndroidKit(shapes,{background:androidBackground,mono,rasterize:rasterizeSvg,progress:d=>setStatus('Compiling Android '+d+' resources…')});
   download(new Blob([bytes],{type:'application/zip'}),'identity-android-draft.zip');
   setStatus('Draft Android resources prepared. Native launcher review remains required.');
  }catch(e){setStatus(e.message);}finally{setBusy(false);}
 }
 async function exportApple(){
  if(dragRef.current||busy)return;
  setBusy(true);
  try{
   const bytes=await compileAppleKit(shapes,{background:appleBackground,mono,rasterize:rasterizeOpaque,progress:n=>setStatus('Compiling Apple '+n+'px resources…')});
   download(new Blob([bytes],{type:'application/zip'}),'identity-apple-draft.zip');
   setStatus('Draft Apple catalog prepared. Xcode and device review remain required.');
  }catch(e){setStatus(e.message);}finally{setBusy(false);}
 }
 async function exportWindows(){
  if(dragRef.current||busy)return;
  setBusy(true);
  try{
   const bytes=await compileWindowsKit(shapes,{mono,rasterize:rasterizeSvg,progress:n=>setStatus('Compiling Windows '+n+'px resources…')});
   download(new Blob([bytes],{type:'application/zip'}),'identity-windows-draft.zip');
   setStatus('Draft Windows resources prepared. Native review remains required.');
  }catch(e){setStatus(e.message);}finally{setBusy(false);}
 }
 function svgExport(){if(dragRef.current)return;try{download(new Blob([serializeSvg(shapes,mono)],{type:'image/svg+xml'}),'identity-candidate.svg');setStatus('Draft SVG prepared for local download.');}catch(e){setStatus(e.message);}}
 async function pngExport(){
  if(dragRef.current)return;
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
 function subtractAbove(){
  if(dragRef.current||!selected)return;
  try{change(subtractCircleAbove(shapes,selected.id));setStatus('Circle subtracted. Undo restores both original layers.');}
  catch(e){setStatus(e.message);}
 }
 function setOpening(cutout){
  if(dragRef.current||!selected)return;
  const {cutout:previous,...base}=selected;
  try{const next=shapes.map(s=>s.id===selected.id?(cutout?{...base,cutout}:base):s);validate(next);change(next);}catch(e){setStatus(e.message);}
 }
 const bound=selected?extent(selected):0;
 const detail=selected?shapeDetail(selected):null;
 const openingMax=selected?.cutout?apertureLimit(selected)-.01-Math.hypot(selected.cutout.x,selected.cutout.y):0;
 const index=selected?shapes.findIndex(s=>s.id===selected.id):-1;
 return <div className="foundry">
 <div className="foundry-project"><div><strong>Draft project</strong><small>Editable layers · local file</small></div><label className="file">Open project<input type="file" aria-label="Open editable project" accept=".json,application/json" onChange={openProject}/></label><button className="action" onClick={saveProject}>Save project</button></div><div className="foundry-toolbar"><div className="foundry-add" aria-label="Add shape">{KINDS.map(k=><button className="action" key={k} onClick={()=>add(k)} disabled={shapes.length>=LIMIT}>+ {names[k]}</button>)}</div><div className="foundry-history"><button className="action" onClick={undo} disabled={!history.past.length}>Undo</button><button className="action" onClick={redo} disabled={!history.future.length}>Redo</button><button className="action" onClick={()=>change([])} disabled={!shapes.length}>Clear</button></div></div>
 <div className="foundry-layout"><section className="foundry-canvas" aria-label="Vector artboard"><div className="foundry-stage"><svg ref={canvasRef} className="foundry-edit-surface" viewBox="0 0 100 100" role="group" tabIndex={0} aria-label="Editable artboard. Select layers in the inspector; arrow keys move selected layer, Shift moves five units." onPointerMove={dragMove} onPointerUp={e=>finishDrag(e,false)} onPointerCancel={e=>finishDrag(e,true)} onLostPointerCapture={e=>finishDrag(e,true)} onKeyDown={canvasKey}>{visible.map(s=><Shape key={s.id} shape={s} mono={mono} onPointerDown={e=>beginDrag(e,s)}/>)}{guides&&<g pointerEvents="none" fill="none" stroke="#8493a8" strokeWidth=".25" strokeDasharray="1.5 1" aria-hidden="true"><rect x="12" y="12" width="76" height="76"/><path d="M50 0V100M0 50H100"/>{groupBounds?<rect x={groupBounds.left} y={groupBounds.top} width={groupBounds.right-groupBounds.left} height={groupBounds.bottom-groupBounds.top} stroke="#526bd1" strokeWidth=".5" strokeDasharray="none"/>:selected&&<rect x={selected.x-bound} y={selected.y-bound} width={2*bound} height={2*bound} stroke="#526bd1" strokeWidth=".5" strokeDasharray="none"/>}</g>}</svg></div><div className="foundry-view"><label className="toggle"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Guides</label><label className="toggle"><input type="checkbox" checked={mono} onChange={e=>setMono(e.target.checked)}/> Monochrome</label><label className="toggle"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap 5u</label><span>100 × 100 units</span><a className="foundry-jump" href="#foundry-layers-title" onClick={e=>{e.preventDefault();const t=document.getElementById("foundry-layers-title");t.focus();t.scrollIntoView({block:"start"});}}>Edit layers</a></div><p className="foundry-hint muted">Drag a shape to move it. Arrow keys move the selected layer; Shift moves 5 units. Hold Alt while dragging to bypass snap.</p><div className="foundry-sizes" aria-label="Actual-size previews">{[16,24,32,48,64].map(n=><div key={n}><svg width={n} height={n} viewBox="0 0 100 100" aria-hidden="true">{visible.map(s=><Shape key={s.id} shape={s} mono={mono}/>)}</svg><small>{n}px</small></div>)}</div></section>
 <aside className="foundry-inspector" aria-label="Layer inspector"><h2 id="foundry-layers-title" tabIndex="-1">Layers</h2><p className="muted">{shapes.length} / {LIMIT} · topmost first</p><div className="foundry-selection"><label className="toggle"><input type="checkbox" checked={multi} onChange={e=>{setMulti(e.target.checked);setGroupIds(selected?[selected.id]:[]);}}/> Multi-select</label>{multi&&<button className="action" disabled={!shapes.length} onClick={()=>{setGroupIds(shapes.map(s=>s.id));setSelection(shapes.at(-1)?.id??0);}}>Select all</button>}</div><div className="foundry-layers">{[...shapes].reverse().map(s=><button key={s.id} className="foundry-layer" aria-pressed={activeIds.includes(s.id)} onClick={()=>toggleLayer(s.id)}><svg width="22" height="22" viewBox="0 0 100 100" aria-hidden="true"><Shape shape={normalize({...s,x:50,y:50,size:84})}/></svg><span>{names[s.kind]} {s.id}</span></button>)}</div>
 {grouped?<div className="foundry-group"><h2>Selection · {activeIds.length}</h2><p className="muted">Drag any selected layer or use arrows to move the whole selection. Relative spacing is preserved.</p><div className="foundry-group-transform"><h3>Transform selection</h3><p className="muted">Around the selection center · each apply is relative to current geometry</p><div className="group-transform-fields"><label>Scale (%)<input type="number" min="10" max="200" step="1" value={groupScale} onChange={e=>setGroupScale(e.target.value)}/></label><label>Rotation (°)<input type="number" min="-359" max="359" step="1" value={groupRotation} onChange={e=>setGroupRotation(e.target.value)}/></label></div><button className="action" disabled={groupScale===''||groupRotation===''} onClick={()=>transformGroup(Number(groupScale),Number(groupRotation))}>Apply transform</button><div className="group-transform-quick"><button className="action" onClick={()=>transformGroup(100,-90)}>Rotate −90°</button><button className="action" onClick={()=>transformGroup(100,90)}>Rotate +90°</button></div></div><div className="foundry-align"><h3>Align selection to artboard</h3><div>{[['x','start','Left'],['x','center','Center X'],['x','end','Right'],['y','start','Top'],['y','center','Center Y'],['y','end','Bottom']].map(([axis,edge,label])=><button className="action" key={axis+edge} onClick={()=>align(axis,edge)}>{label}</button>)}</div></div><div className="foundry-align foundry-distribution"><h3>Equal gaps</h3><div>{[['x','Horizontal'],['y','Vertical']].map(([axis,label])=><button className="action" key={axis} disabled={activeIds.length<3} onClick={()=>{try{change(distributeSelection(shapes,activeIds,axis));setStatus('Selection distributed.');}catch(e){setStatus(e.message);}}}>{label}</button>)}</div></div><label className="foundry-color">Shared solid fill {mixedFill&&<span className="muted">Mixed colors · changing the fill applies to all</span>}<input type="color" value={selected.color} onChange={e=>change(shapes.map(s=>activeIds.includes(s.id)?{...s,color:e.target.value}:s))}/></label>{mixedFill&&<button className="action" onClick={()=>change(shapes.map(s=>activeIds.includes(s.id)?{...s,color:selected.color}:s))}>Use active layer color</button>}<button className="action" onClick={()=>{if(dragRef.current)return;change(shapes.filter(s=>!activeIds.includes(s.id)));setGroupIds([]);}}>Delete selected</button></div>:selected&&<><div className="foundry-layer-actions"><button className="action" disabled={index===shapes.length-1} onClick={()=>change(moveLayer(shapes,selected.id,1))}>Raise</button><button className="action" disabled={index===0} onClick={()=>change(moveLayer(shapes,selected.id,-1))}>Lower</button><button className="action" disabled={shapes.length>=LIMIT} onClick={duplicate}>Duplicate</button><button className="action" onClick={()=>change(shapes.filter(s=>s.id!==selected.id))}>Delete</button></div><h2>Geometry</h2><p className="muted foundry-safe">{selected.x-bound<12||selected.y-bound<12||selected.x+bound>88||selected.y+bound>88?"Layer extends beyond the reference safe area.":"Layer bounds fit within the reference safe area."}</p><div className="geometry-fields">{[['x','Center X'],['y','Center Y'],['size','Size']].map(([key,label])=><label key={key}>{label}<input type="number" step={key==='size'?1:.5} min={key==='size'?8:bound} max={key==='size'?100:100-bound} value={selected[key]} onChange={e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))patch({[key]:e.target.valueAsNumber});}}/></label>)}</div><div className="foundry-transform"><label>Rotation (°)<input type="number" min="0" max="359" step="1" value={selected.angle??0} onChange={e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))patch({angle:e.target.valueAsNumber});}}/></label><button className="action" onClick={()=>patch({angle:(selected.angle??0)+45})}>Rotate 45°</button><button className="action" onClick={()=>patch({x:50,y:50})}>Center layer</button></div>{detail&&<div className="foundry-detail"><label>{detail.label}<span className="foundry-detail-readout">{selected.detail??detail.initial}%</span><input type="range" min={detail.min} max={detail.max} step="1" value={selected.detail??detail.initial} onChange={e=>patch({detail:Number(e.target.value)})}/></label><button className="action" onClick={()=>{const {detail:discard,...rest}=selected;change(shapes.map(s=>s.id===selected.id?rest:s));}}>Reset shape detail</button></div>}{apertureLimit(selected)>0&&<details className="foundry-opening"><summary>Negative space{selected.cutout?' · active':''}</summary><p className="muted">Create a transparent circular opening in this layer, or subtract a fully contained circle directly above it. Artwork below can show through.</p>{selected.cutout?<><label>Opening radius (% of half-size)<span>{(selected.cutout.radius*100).toFixed(1)}%</span><input type="range" min="5" max={Math.max(5,openingMax*100)} value={selected.cutout.radius*100} step="any" onChange={e=>setOpening({...selected.cutout,radius:Math.min(openingMax,Number(e.target.value)/100)})}/></label><button className="action" onClick={()=>setOpening({...selected.cutout,x:0,y:0})}>Center opening</button><button className="action" onClick={()=>setOpening(null)}>Remove opening</button></>:<><button className="action" onClick={()=>setOpening({x:0,y:0,radius:.28})}>Add centered opening</button><button className="action" disabled={shapes[index+1]?.kind!=='circle'||!!shapes[index+1]?.cutout} onClick={subtractAbove}>Subtract circle above</button></>}</details>}<div className="foundry-align"><h3>Align to artboard</h3><div>{[['x','start','Left'],['x','center','Center X'],['x','end','Right'],['y','start','Top'],['y','center','Center Y'],['y','end','Bottom']].map(([axis,edge,label])=><button className="action" key={axis+edge} onClick={()=>align(axis,edge)}>{label}</button>)}</div></div><label className="foundry-color">Solid fill<input type="color" value={selected.color} onChange={e=>patch({color:e.target.value})}/></label><div className="foundry-palette">{COLORS.map(c=><button key={c} className="action" onClick={()=>patch({color:c})} aria-label={'Set fill '+c}><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="1" y="1" width="20" height="20" rx="5" fill={c} stroke="#8493a8"/></svg></button>)}</div></>}
 </aside></div>
 <div className="foundry-export"><div><h2>Export candidate</h2><p className="muted">Transparent background · solid vector geometry · no guides in output</p></div><button className="action" disabled={!shapes.length} onClick={svgExport}>Export SVG</button><label>PNG size<select value={pngSize} onChange={e=>setPngSize(e.target.value)}>{[64,128,256,512,1024].map(n=><option key={n} value={n}>{n}px</option>)}</select></label><button className="action" disabled={!shapes.length||busy} onClick={pngExport}>Export PNG</button></div>
 <IdentityVault snapshot={snapshot} download={download} onReplace={replaceWorkspace} onRecover={()=>recovery&&replaceWorkspace(recovery)} hasRecovery={!!recovery} disabled={!!dragPreview||busy}/><IdentityTypography key={"lettering-"+vaultEpoch} shapes={shapes} download={download} value={lettering} setValue={guardedLettering}/><IdentityVariants key={"micro-"+vaultEpoch} shapes={shapes} mono={mono} download={download} history={microHistory} setHistory={guardedMicro}/><IdentityRefinement shapes={shapes} mono={mono} onApply={next=>{if(dragRef.current)return false;change(next);setStatus("Master refinement applied. Undo restores the previous geometry.");return true;}}/><IdentityOptics shapes={shapes} mono={mono}/><IdentityPreview shapes={shapes} mono={mono} androidBackground={androidBackground} appleBackground={appleBackground}/><section className="export-center" aria-labelledby="export-center-title"><div className="export-center-head"><div><h2 id="export-center-title">Identity Export Center</h2><p className="muted">Choose a target. All packages remain draft assets.</p></div><label>Export platform<select aria-label="Export platform" value={exportProfile} onChange={e=>setExportProfile(e.target.value)}><option value="general">General / web</option><option value="android">Android</option><option value="apple">Apple</option><option value="windows">Windows</option></select></label></div><section hidden={exportProfile!=="general"} className="foundry-kit" aria-labelledby="foundry-kit-title"><div><h2 id="foundry-kit-title">Identity Compiler</h2><p className="muted">One ZIP · SVG master, {ICON_SIZES.length} PNG sizes, {ICO_SIZES.length}-resolution ICO favicon and SHA-256 manifest. Draft assets only.</p><p className="muted">PNG: {ICON_SIZES.join(', ')} px. Native launcher packaging and platform mask validation remain separate.</p></div><button className="action" disabled={!shapes.length||busy} onClick={exportKit}>Export icon kit</button></section><section hidden={exportProfile!=="android"} className="foundry-kit android-kit" aria-labelledby="android-kit-title"><div><h2 id="android-kit-title">Android launcher resources</h2><p className="muted">Adaptive foreground, themed monochrome, solid background and legacy fallback · five densities. Artwork fitted to a centered 60dp square.</p><p className="muted">API 26 adaptive · API 33 themed · native mask review required.</p></div><label>Solid background<input type="color" value={androidBackground} onChange={e=>setAndroidBackground(e.target.value)}/></label><button className="action" disabled={!shapes.length||busy} onClick={exportAndroid}>Export Android kit</button></section><section hidden={exportProfile!=="apple"} className="foundry-kit android-kit apple-kit" aria-labelledby="apple-kit-title"><div><h2 id="apple-kit-title">Apple app icon catalogs</h2><p className="muted">iOS and iPadOS 1024px single-size master · ten macOS slots · opaque RGB PNGs.</p><p className="muted">Flat bitmap profile; no baked-in system mask or Icon Composer layers.</p></div><label>Solid background<input type="color" value={appleBackground} onChange={e=>setAppleBackground(e.target.value)}/></label><button className="action" disabled={!shapes.length||busy} onClick={exportApple}>Export Apple kit</button></section><section hidden={exportProfile!=="windows"} className="foundry-kit windows-kit" aria-labelledby="windows-kit-title"><div><h2 id="windows-kit-title">Windows application assets</h2><p className="muted">Seven-resolution desktop ICO · packaged-app logos at 100%, 200%, 400% · five target sizes.</p><p className="muted">Transparent artwork. Asset files only; Windows shell and MSIX review required.</p></div><button className="action" disabled={!shapes.length||busy} onClick={exportWindows}>Export Windows kit</button></section></section><p role="status" className="muted">{status}</p><p className="muted">Project files preserve editable geometry; save before closing. Openings are transparent within their own layer; they do not erase artwork beneath it. Source checks and professional visual approval remain separate.</p></div>;
}
