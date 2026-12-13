import React,{useState,useRef} from 'react';
import {geometry,serializeSvg} from './foundry-model.mjs';
import {fitArtwork,centerByMass} from './identity-refinement.mjs';
import {inspectArtwork} from './identity-optics.mjs';
function Sample({shapes,mono,label}){
 const artwork=shapes.map(s=>{
 const {tag,attrs}=geometry(s),props={...attrs,key:s.id,fill:mono?'#000000':s.color};
 if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
 return React.createElement(tag,props);
 });
 return <div className="refinement-sample"><span>{label}</span><svg className="refinement-artboard" viewBox="0 0 100 100" role="img" aria-label={label+' artwork'}><g>{artwork}</g><g fill="none" stroke="#8996a9" strokeWidth=".35" strokeDasharray="2 2" pointerEvents="none"><rect x="12" y="12" width="76" height="76"/><path d="M50 0V100M0 50H100"/></g></svg><div className="refinement-mini">{[16,32].map(n=><div key={n}><svg width={n} height={n} viewBox="0 0 100 100" aria-hidden="true">{artwork}</svg><small>{n}px</small></div>)}</div></div>;
}
export default function IdentityRefinement({shapes,mono,onApply}){
 const [target,setTarget]=useState('76'),[candidate,setCandidate]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const running=useRef(false);
 const current=candidate?.source===shapes&&candidate.mono===mono?candidate:null;
 const latest=useRef({shapes,mono});latest.current={shapes,mono};
 function fit(){
  setError('');try{setCandidate({source:shapes,mono,shapes:fitArtwork(shapes,Number(target)),description:'Centered '+target+'% envelope · whole-unit layer sizes'});}catch(e){setCandidate(null);setError(e.message);}
 }
 async function optical(){
  if(running.current||!shapes.length)return;
  running.current=true;setBusy(true);setError('');
  try{
   const rows=await inspectArtwork(serializeSvg(shapes,mono),'#ffffff');
   if(latest.current.shapes!==shapes||latest.current.mono!==mono)return;
   const next=centerByMass(shapes,rows.at(-1).center);
   setCandidate({source:shapes,mono,shapes:next.shapes,description:next.limited?'Alpha center correction · limited by artboard bounds':'Alpha center correction · estimated from 64px raster'});
  }catch(e){if(latest.current.shapes===shapes&&latest.current.mono===mono){setCandidate(null);setError(e.message);}}finally{running.current=false;setBusy(false);}
 }
 return <section className="identity-refinement" aria-labelledby="refinement-title"><div className="optics-head"><div><h2 id="refinement-title">Identity Refinement</h2><p className="muted">Compare master geometry before committing a change.</p></div></div>
 <div className="refinement-controls"><label>Master envelope<select aria-label="Master envelope" disabled={busy} value={target} onChange={e=>{setTarget(e.target.value);setCandidate(null);}}>{[64,76,88].map(n=><option key={n} value={n}>{n}%</option>)}</select></label><button className="action" disabled={!shapes.length||busy} onClick={fit}>Preview fit</button><button className="action" disabled={!shapes.length||busy} onClick={optical}>Preview alpha centering</button></div>
 <div className="refinement-comparison"><Sample shapes={shapes} mono={mono} label="Current master"/>{current?<Sample shapes={current.shapes} mono={mono} label="Proposed master"/>:<div className="refinement-empty muted">Choose a refinement to compare.</div>}</div>
 <p aria-live="polite" className="muted refinement-status">{error||(current?current.description:candidate?'Master changed. Generate a new proposal.':'No changes to the source artwork.')}</p>
 <div className="refinement-actions"><button className="action" disabled={!current||busy} onClick={()=>{if(onApply(current.shapes)!==false)setCandidate(null);}}>Apply refinement</button><button className="action" disabled={!current||busy} onClick={()=>setCandidate(null)}>Discard proposal</button></div>
 <p className="muted optics-note">Dashed guides show the 76% reference envelope. Alpha centering estimates painted mass, not human optical balance. Platform compilers refit the master independently; these changes do not set platform-specific optical sizes.</p></section>;
}
