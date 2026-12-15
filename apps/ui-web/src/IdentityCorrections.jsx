import React,{useState} from 'react';
const sources=import.meta.glob('./correction-icons/*.svg',{eager:true,query:'?raw',import:'default'});
const urls=import.meta.glob('./correction-icons/*.svg',{eager:true,query:'?url',import:'default'});
const studies=[
 ['messenger','Messenger','Message Line','One speech bubble with written lines.'],
 ['ai-chatroom','AI Chatroom','Conversation Ensemble','Participant counters with a secondary reply.'],
 ['tv-launcher','TV Launcher','Screen Select','Widescreen television with a play target and navigation tiles.']
];
const path=(id,micro=false)=>'./correction-icons/'+id+(micro?'-micro':'')+'.svg';
export default function IdentityCorrections({download}){
 const [appearance,setAppearance]=useState('color'),[optical,setOptical]=useState(true);
 return <details className="identity-corrections" aria-labelledby="correction-studies-title">
 <summary id="correction-studies-title">Historical correction studies — product scope unverified</summary>
 <p className="muted">Held from active development pending product lifecycle verification. Historical draft geometry only.</p>
 <div className="collection-controls" aria-label="Correction appearance">{[['color','Color'],['mono','Mono'],['reverse','Reverse']].map(([id,label])=><button key={id} className="action" aria-pressed={appearance===id} onClick={()=>setAppearance(id)}>{label}</button>)}</div>
 <label className="semantic-optical-toggle"><input type="checkbox" checked={optical} onChange={e=>setOptical(e.target.checked)}/> Use dedicated 16/24px artwork</label>
 <div className="correction-proofs" data-appearance={appearance}>{studies.map(([id,label,name,desc])=><div className="correction-row" key={id}>
 <img src={urls[path(id)]} width="96" height="96" alt={label+' draft mark'}/>
 <div className="correction-copy"><strong>{label} · {name}</strong><small>{desc}</small>
 <div className="correction-sizes">{[16,24,32,48].map(n=><div key={n}><img data-variant={optical&&n<=24?'micro':'master'} src={urls[path(id,optical&&n<=24)]} width={n} height={n} alt=""/><small>{n}px</small></div>)}</div>
 <div className="vault-actions">{[false,true].map(micro=><button key={String(micro)} className="action" onClick={()=>download(new Blob([sources[path(id,micro)]],{type:'image/svg+xml'}),id+(micro?'-micro':'')+'-draft.svg')}>{micro?'Micro SVG':'Master SVG'}</button>)}</div></div></div>)}</div>
 <p className="muted">GoreeCloud UI replacement: text-only design discovery under the existing replacement brief; no new mark selected. The other studies remain separate from the primitive editor and native export pipeline.</p></details>;
}
