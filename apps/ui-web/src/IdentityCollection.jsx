import React,{useState} from 'react';
import {COLLECTION,candidateWorkspace} from './identity-collection.mjs';
import {geometry} from './foundry-model.mjs';
import {serializeVault} from './identity-vault.mjs';
import SemanticIconReferences from './SemanticIconReferences.jsx';
import IdentityCorrections from './IdentityCorrections.jsx';
import EcosystemRoster from './EcosystemRoster.jsx';
import CurrentClientStudies from './CurrentClientStudies.jsx';
function Mark({shapes,size,ink}){
 return <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">{shapes.map(s=>{
  const {tag,attrs}=geometry(s),props={...attrs,key:s.id,fill:ink||s.color};
  if(props['fill-rule']){props.fillRule=props['fill-rule'];delete props['fill-rule'];}
  return React.createElement(tag,props);
 })}</svg>;
}
export default function IdentityCollection({download,onStage,disabled}){
 const [selected,setSelected]=useState(COLLECTION[0].id),[appearance,setAppearance]=useState('light');
 const item=COLLECTION.find(c=>c.id===selected),workspace=candidateWorkspace(selected);
 const ink=appearance==='mono'?'#18233d':appearance==='reverse'?'#fff':null;
 return <section className="identity-collection" aria-labelledby="collection-title">
 <div className="optics-head"><div><h2 id="collection-title">Identity Collection</h2><p className="muted">Recognizable product subjects · draft studies only</p></div></div>
 <EcosystemRoster/>
 <CurrentClientStudies download={download}/>
 <IdentityCorrections download={download}/>
 <SemanticIconReferences/>
 <details className="collection-legacy"><summary>Earlier studies — historical, not active products</summary>
 <div className="collection-list" aria-label="Identity candidates">{COLLECTION.map(c=><button key={c.id} className="collection-row" aria-pressed={selected===c.id} onClick={()=>setSelected(c.id)}><Mark shapes={candidateWorkspace(c.id).master} size={40}/><span><strong>{c.name}</strong><small>{c.product}</small></span><small>Revise</small></button>)}</div>
 <div className="collection-detail"><h3>{item.name}</h3><p>{item.purpose}</p><div className="collection-controls" aria-label="Candidate appearance">{[['light','Color'],['mono','Mono'],['reverse','Reverse']].map(([v,n])=><button className="action" key={v} aria-pressed={appearance===v} onClick={()=>setAppearance(v)}>{n}</button>)}</div>
 <div className="collection-proof" data-appearance={appearance}><div className="collection-large"><Mark shapes={workspace.master} size={112} ink={ink}/><small>Master</small></div><div className="collection-small">{[16,24,32,48].map(n=><div key={n}><Mark shapes={n<=32?workspace.micro:workspace.master} size={n} ink={ink}/><small>{n}px</small></div>)}</div></div>
 <p className="muted collection-review">{item.review}</p><p className="muted collection-review">Proposed colors only · no canonical replacement or trademark clearance.</p>
 <div className="vault-actions"><button className="action vault-primary" disabled={disabled} onClick={()=>onStage(item.name+' · candidate',workspace)}>Stage candidate</button><button className="action" onClick={()=>download(new Blob([serializeVault(workspace)],{type:'application/json'}),item.id+'.gcvault.json')}>Download candidate</button></div></div>
 </details>
 </section>;
}
