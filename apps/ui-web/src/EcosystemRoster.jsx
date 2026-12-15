import React,{useState} from 'react';
import {ROSTER_DATE,rosterRows,suiteRows,filterRoster} from './ecosystem-roster.mjs';
const rows=rosterRows(),suite=suiteRows(),kinds=[...new Set(rows.map(r=>r.kind))].sort();
export default function EcosystemRoster(){
 const [kind,setKind]=useState('application'),[query,setQuery]=useState('');
 const visible=filterRoster(rows,kind,query);
 return <section className="ecosystem-roster" aria-labelledby="ecosystem-roster-title">
 <h3 id="ecosystem-roster-title">Current ecosystem source inventory</h3>
 <p className="muted">Public source reconciliation · {ROSTER_DATE}. Repository presence is not an active product, release or deployment guarantee. Classifications are preliminary; no identity approval inferred.</p>
 <div className="ecosystem-roster-controls"><label>Source category<select aria-label="Source category" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All source records</option>{kinds.map(k=><option key={k} value={k}>{k.replaceAll('-',' ')}</option>)}</select></label><label>Search sources<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Product or repository"/></label></div>
 <p className="muted">{visible.length} of {rows.length} source records</p>
 <div className="semantic-queue ecosystem-source-list">{visible.map(r=><div key={r.id}><strong>{r.id}</strong><span>{r.description||'Purpose requires verification'}</span><small>{r.state.replaceAll('-',' ')} · {r.maturity.replaceAll('-',' ')} · identity scope review needed</small><small><a href={'https://github.com/GoreeCloud/'+r.repository+(r.sourcePath?'/tree/HEAD/'+r.sourcePath:'')} target="_blank" rel="noreferrer">{r.repository}{r.sourcePath?'/'+r.sourcePath:''}</a>{r.finding?' · '+r.finding:''}</small></div>)}{!visible.length&&<p className="muted">No sources match.</p>}</div>
 <details className="semantic-inventory"><summary>Suite catalog reconciliation · {suite.length} entries</summary><p className="muted">Catalog links may be stale. Unverified does not mean discontinued.</p><div className="semantic-queue suite-reconciliation">{suite.map(r=><div key={r.name}><strong>{r.name}</strong><span>{r.status.replaceAll('-',' ')}</span><small>{r.purpose}</small></div>)}</div></details>
 </section>;
}
