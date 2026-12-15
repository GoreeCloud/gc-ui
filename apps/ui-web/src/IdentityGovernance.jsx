import React,{useState,useRef} from 'react';
import {REVIEW_DIMENSIONS,REVIEW_BYTES,assessReview,createReview,verifyReview} from './identity-governance.mjs';
import {serializeVault} from './identity-vault.mjs';
import {sha256} from './icon-compiler.mjs';
const initialRows=()=>REVIEW_DIMENSIONS.map(d=>({id:d.id,score:null,evidence:''}));
const labels=['Product meaning','Distinctiveness','Flat craftsmanship','Optical geometry','Small-size clarity','Palette & appearance','Typography & lockups','Provenance & platform'];
const outcomes={'correction-required':'Corrections required','not-adequately-audited':'Evidence incomplete','ready-for-external-review':'Ready for external review'};
export default function IdentityGovernance({snapshot,download,disabled}){
 const [meta,setMeta]=useState({productId:'',assetRevision:'',reviewer:'',reviewDate:new Date().toISOString().slice(0,10),findings:''}),[rows,setRows]=useState(initialRows),[status,setStatus]=useState('No review record prepared.'),[record,setRecord]=useState(null),[busy,setBusy]=useState(false),[reviewSource,setReviewSource]=useState(null);
 const running=useRef(false);
 const patch=(k,v)=>{setMeta(m=>({...m,[k]:v}));setRecord(null);};
 const changeRow=(i,p)=>{if(reviewSource===null)setReviewSource(source);setRows(r=>r.map((x,j)=>i===j?{...x,...p}:x));setRecord(null);};
 let source='';try{source=serializeVault(snapshot);}catch{}
 const staleSource=reviewSource!==null&&reviewSource!==source;
 const outcome=assessReview(rows).outcome;
 const current=record?.source===source&&!!source;
 async function prepare(){
  if(running.current||!source||staleSource)return;running.current=true;setBusy(true);
  try{const next=await createReview(snapshot,meta,rows);setRecord({source,data:next});setStatus('Draft review record prepared. Workspace hash recorded.');}
  catch(e){setStatus(e.message);}finally{running.current=false;setBusy(false);}
 }
 async function open(e){
  const file=e.target.files?.[0];e.target.value='';if(!file||running.current)return;
  running.current=true;setBusy(true);setRecord(null);
  try{if(file.size>REVIEW_BYTES)throw Error('Review exceeds 256 KiB');const data=await verifyReview(await file.text());
   const matches=!!source&&await sha256(new TextEncoder().encode(source))===data.assetSha256;
   setStatus('Review hash and outcome verified. '+(matches?'Matches workspace at verification.':'Different workspace revision.')+(data.registryRevision==='1.1'?' Legacy 1.1 record: reassess under the current recognition rule.':'')+' Reviewer assertions are not authenticated.');
  }catch(err){setStatus(err.message);}finally{running.current=false;setBusy(false);}
 }
 return <section className="identity-governance" aria-labelledby="governance-title">
 <div className="optics-head"><div><h2 id="governance-title">Identity Governance</h2><p className="muted">Eight-dimension review · product recognition is mandatory</p></div><span className="review-state">{staleSource?"Workspace changed · review again":outcomes[outcome]}</span></div>
 {staleSource&&<div className="vault-actions"><p className="muted">Artwork or export settings changed. Start a new assessment to avoid reusing evidence from another revision.</p><button className="action" disabled={busy||disabled} onClick={()=>{setRows(initialRows());setReviewSource(null);setRecord(null);setMeta(m=>({...m,findings:"",assetRevision:""}));setStatus("New assessment started.");}}>Start new assessment</button></div>}
 <fieldset disabled={busy||disabled||staleSource}><legend>Revision and reviewer</legend><div className="review-meta">{[['productId','Product ID',80],['assetRevision','Draft revision',80],['reviewer','Reviewer (self-reported)',120],['reviewDate','Review date',10]].map(([key,label,max])=><label key={key}>{label}<input type={key==='reviewDate'?'date':'text'} maxLength={max} value={meta[key]} onChange={e=>patch(key,e.target.value)}/></label>)}</div>
 <div className="review-dimensions">{REVIEW_DIMENSIONS.map((d,i)=><details key={d.id}><summary><span>{labels[i]}</span><span>{rows[i].score===null?'Unreviewed':rows[i].score==='na'?'N/A':rows[i].score+' / 3'}</span></summary><p className="muted">{d.evidence}</p><label>Assessment<select aria-label={labels[i]+' assessment'} value={rows[i].score??''} onChange={e=>changeRow(i,{score:e.target.value===''?null:e.target.value==='na'?'na':Number(e.target.value)})}><option value="">Unreviewed</option><option value="0">0 · Fails</option><option value="1">1 · Correction required</option><option value="2">2 · Meets standard</option><option value="3">3 · Exceptional</option>{d.id!=='purpose'&&<option value="na">Not applicable</option>}</select></label><label>Evidence reference / N/A rationale<textarea maxLength={1000} value={rows[i].evidence} onChange={e=>changeRow(i,{evidence:e.target.value})}/></label></details>)}</div>
 <label>Findings and remediation<textarea maxLength={2000} value={meta.findings} onChange={e=>patch('findings',e.target.value)}/></label></fieldset>
 <div className="vault-actions"><button className="action vault-primary" disabled={busy||disabled||!source||staleSource} onClick={prepare}>Prepare review record</button><button className="action" disabled={!current||busy||disabled} onClick={()=>download(new Blob([JSON.stringify(record.data,null,2)+'\n'],{type:'application/json'}),'identity-review.gcreview.json')}>Download review record</button><label className="file">Verify review file<input type="file" aria-label="Verify review file" accept=".json,application/json" disabled={busy||disabled} onChange={open}/></label></div>
 {record&&<p className="review-hash muted">{current?'Workspace SHA-256: '+record.data.assetSha256:'Workspace changed. Prepare a new review record.'}</p>}
 <p aria-live="polite" className="muted optics-note">{status}</p><p className="muted optics-note">Evidence references and reviewer identity are self-reported. Hashes bind the workspace, not the truth of the review. No averaged scores, automatic approval, canonical replacement or publication. Save the review record to retain it.</p>
 </section>;
}
