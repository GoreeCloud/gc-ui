import roster from '../../../registry/ecosystem-source-roster.v1.json' with {type:'json'};
export const ROSTER_DATE=roster.observedDate;
export const rosterRows=()=>roster.repositories.filter(r=>roster.scopeOverrides?.[r.id]?.status!=='not-current-product').map(r=>({...r}));
export const suiteRows=()=>roster.suiteEntries.map(r=>({...r}));
export function filterRoster(rows,kind,query){
 const q=query.trim().toLowerCase();
 return rows.filter(r=>(kind==='all'||r.kind===kind)&&(!q||[r.id,r.repository,r.description,r.maturity].some(v=>v.toLowerCase().includes(q))));
}
