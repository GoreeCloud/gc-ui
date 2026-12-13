import React,{useState,useRef} from 'react';
import {serializeSvg,geometry} from './foundry-model.mjs';
import {inspectArtwork,OPTIC_SIZES} from './identity-optics.mjs';
function Art({shapes,mono,size}){
 return <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">{shapes.map(s=>{
  const {tag,attrs}=geometry(s),props={...attrs,key:s.id,fill:mono?'#000000':s.color};
  if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
  return React.createElement(tag,props);
 })}</svg>;
}
const backgrounds=[['#ffffff','Light'],['#18233d','Dark'],['#808080','Neutral']];
const pct=n=>n===null?'—':n.toFixed(1)+'%';
export default function IdentityOptics({shapes,mono}){
 const [background,setBackground]=useState('#ffffff'),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const running=useRef(false);
 const svg=shapes.length?serializeSvg(shapes,mono):'';
 const key=svg+'|'+background;
 const current=result?.key===key?result.rows:null;
 async function run(){
  if(!svg||running.current)return;
  running.current=true;setBusy(true);setError('');
  try{setResult({key,rows:await inspectArtwork(svg,background)});}
  catch(e){setError(e.message);}
  finally{running.current=false;setBusy(false);}
 }
 return <section className="identity-optics" aria-labelledby="optics-title">
 <div className="optics-head"><div><h2 id="optics-title">Identity Optics</h2><p className="muted">Raster evidence at real icon sizes. Heuristics only — not visual approval.</p></div><button className="action" disabled={!svg||busy} onClick={run}>{busy?'Inspecting…':'Inspect artwork'}</button></div>
 <div className="optics-preview" data-backdrop={background}>
 <div className="optics-bg" aria-label="Preview background">{backgrounds.map(([v,n])=><button key={v} className="action" aria-pressed={background===v} onClick={()=>setBackground(v)}>{n}</button>)}</div>
 <div className="optics-samples">{OPTIC_SIZES.map(n=><div key={n}><Art shapes={shapes} mono={mono} size={n}/><small>{n}px</small></div>)}</div></div>
 {current?<><div className="optics-results"><table><thead><tr><th scope="col">Size</th><th scope="col">Coverage</th><th scope="col">Low contrast</th><th scope="col">Edge pixels</th><th scope="col">Center offset</th></tr></thead><tbody>{current.map(r=><tr key={r.size}><th scope="row">{r.size}px</th><td>{pct(r.coverage)}</td><td>{pct(r.lowContrast)}</td><td>{r.border}</td><td>{pct(r.centerOffset)}</td></tr>)}</tbody></table></div><p className="muted optics-note">Low contrast: share of pixels with at least 50% alpha and less than 3:1 contrast against the selected background. Coverage and center offset use alpha weights. Edge contact is a review flag, not proof of clipping. No score measures visual legibility.</p></>:<p className="muted optics-note">{result?'Artwork or background changed. Inspect again for current evidence.':'Inspect to measure the current draft.'}</p>}
 <p aria-live="polite" className="optics-status muted">{error|| (current?'Raster inspection complete. Human review required.':'')}</p>
 </section>;
}
