import React,{useState} from 'react';
import {semanticInventory,INVENTORY_REVISION} from './semantic-proof-model.mjs';
const rows=semanticInventory();
export default function SemanticInventory(){
 const [filter,setFilter]=useState('all');
 const visible=rows.filter(r=>filter==='all'||(filter==='source'&&r.source==='review-required')||(filter==='subject'&&!r.subject)||(filter==='missing'&&!r.path));
 return <details className="semantic-inventory"><summary>Canonical icon review queue · {rows.length} inventoried products</summary>
 <p className="muted">Pinned brand-assets inventory · {INVENTORY_REVISION.slice(0,12)}. Source inspection and subject mapping are not visual acceptance. Every product still needs independent recognition evidence. Browser uses shared approved artwork; a missing direct file is not a missing identity.</p>
 <label>Review queue filter<select aria-label="Review queue filter" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All products</option><option value="source">Source review required</option><option value="subject">Subject definition needed</option><option value="missing">No direct app-icon file</option></select></label>
 <div className="semantic-queue" aria-label="Canonical icon review queue">{visible.map(r=><div key={r.id}><strong>{r.id}</strong><span>{r.subject??'Define recognizable product subject'}</span><small>{r.source==='not-found'?'No direct file':r.source==='source-pass'?'Source screen passed':'Source review required'}{r.gradient?' · gradient present':''} · recognition unreviewed</small></div>)}</div>
 <p className="muted">Reference library coverage is not canonical adoption. Tasks, Calendar, Settings and Banking are subjects in the policy but not separate directories in this pinned inventory.</p></details>;
}
