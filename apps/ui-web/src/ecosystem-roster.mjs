import roster from '../../../registry/ecosystem-source-roster.v1.json' with {type:'json'};
export const ROSTER_DATE=roster.observedDate;
export const rosterRows=()=>roster.repositories.filter(r=>roster.scopeOverrides?.[r.id]?.status!=='not-current-product').map(r=>({...r}));
export const suiteRows=()=>roster.suiteEntries.map(r=>({...r}));
export function filterRoster(rows,kind,query,priority="all"){
 const q=query.trim().toLowerCase();
 return rows.filter(r=>(kind==='all'||r.kind===kind)&&(priority==='all'||r.reviewPriority===priority||priority==='review-now'&&['review-existing','review-client'].includes(r.reviewPriority))&&(!q||[r.id,r.repository,r.description,r.maturity,r.subject??""].some(v=>v.toLowerCase().includes(q))));
}

export const lifecycleSummary=()=>rosterRows().filter(r=>r.kind==="application").reduce((counts,r)=>({...counts,[r.maturity]:(counts[r.maturity]??0)+1}),{});
