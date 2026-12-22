import React,{useState} from 'react';
const urls=import.meta.glob('./current-client-icons/*.svg',{eager:true,query:'?url',import:'default'});
const raws=import.meta.glob('./current-client-icons/*.svg',{eager:true,query:'?raw',import:'default'});
const studies=[
 ['memos','Memos','Ruled Ledger','A single upright written memo with a heading and ruled margin.','Web favicon candidate'],
 ['gif','GIFs','Motion Frames','Layered picture frames with landscape and motion cues.','Android launcher candidate']
];
const path=(id,micro=false)=>'./current-client-icons/'+id+(micro?'-micro':'')+'.svg';
export default function CurrentClientStudies({download}){
 const [mode,setMode]=useState('color'),[optical,setOptical]=useState(true),[labels,setLabels]=useState(true);
 return <section className="current-client-studies" aria-labelledby="client-studies-title">
 <h3 id="client-studies-title">Current application identity studies</h3>
 <p className="muted">Verified client gaps · two original draft directions. Proposed palettes only.</p>
 <div className="collection-controls" aria-label="Current client proof appearance">{[['color','Color'],['mono','Mono'],['reverse','Reverse']].map(([id,label])=><button key={id} className="action" aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}</div>
 <div className="client-proof-options"><label className="semantic-optical-toggle"><input type="checkbox" checked={optical} onChange={e=>setOptical(e.target.checked)}/> Dedicated 16/24px artwork</label><button className="action" aria-pressed={!labels} onClick={()=>setLabels(v=>!v)}>{labels?'Hide labels':'Show labels'}</button></div>
 <div className="correction-proofs" data-appearance={mode} data-labels={labels}>{studies.map(([id,name,concept,description,target],i)=><div key={id} className="correction-row">
 <img src={urls[path(id)]} width="96" height="96" alt={labels?name+' draft mark':''}/>
 <div className="correction-copy"><strong>{labels?name+' · '+concept:'Study '+(i+1)}</strong>{labels&&<small>{description} {target}.</small>}
 <div className="correction-sizes">{[16,24,32,48].map(n=><div key={n}><img data-variant={optical&&n<=24?'micro':'master'} src={urls[path(id,optical&&n<=24)]} width={n} height={n} alt=""/><small>{n}px</small></div>)}</div>
 {labels&&<div className="vault-actions">{[false,true].map(micro=><button key={String(micro)} className="action" onClick={()=>download(new Blob([raws[path(id,micro)]],{type:'image/svg+xml'}),id+(micro?'-micro':'')+'-draft.svg')}>{micro?'Micro SVG':'Master SVG'}</button>)}</div>}</div></div>)}</div>
 <p className="muted">Label hiding is an informal proof, not an independent recognition study. Source paths are not yet editable in Foundry. No approved artwork or installed client is changed.</p>
 </section>;
}
