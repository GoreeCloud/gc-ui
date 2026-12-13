import React,{useState} from 'react';
import SemanticInventory from './SemanticInventory.jsx';
import {proofRole,MICRO_SUBJECTS} from './semantic-proof-model.mjs';
import policy from '../../../registry/application-icon-semantics.v1.json';
const sources=import.meta.glob('./semantic-icons/*.svg',{eager:true,query:'?url',import:'default'});
const microSources=import.meta.glob('./semantic-micro/*.svg',{eager:true,query:'?url',import:'default'});
const groups=[
 ['productivity','Productivity',[['notes','Notes'],['tasks','Tasks'],['calendar','Calendar'],['files','Files']]],
 ['communication','Communication',[['messenger','Messenger'],['ai-chatroom','AI Chatroom'],['contacts','Contacts'],['dialer','Dialer'],['notify','Notify']]],
 ['media','Media',[['photos','Photos'],['gallery','Gallery'],['music','Music']]],
 ['system','System tools',[['search','Search'],['keyboard','Keyboard'],['settings','Settings'],['system-manager','System Manager']]],
 ['services','Services',[['browser','Browser'],['banking','Banking']]]
];
export default function SemanticIconReferences(){
 const [appearance,setAppearance]=useState('color'),[group,setGroup]=useState('productivity'),[unlabeled,setUnlabeled]=useState(false),[optical,setOptical]=useState(true);
 const references=groups.find(g=>g[0]===group)[2];
 return <section className="semantic-references" aria-labelledby="semantic-title">
  <h3 id="semantic-title">Purpose before decoration</h3>
  <p>18 subject studies. Every application icon must visibly resemble the product or its primary function. Recognition without labels or color is mandatory.</p>
  <div className="semantic-toolbar"><label>Subject category<select aria-label="Subject category" value={group} onChange={e=>setGroup(e.target.value)}>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="action" aria-pressed={unlabeled} onClick={()=>setUnlabeled(v=>!v)}>{unlabeled?'Reveal labels':'Hide labels for review'}</button></div>
  <div className="collection-controls" aria-label="Semantic reference appearance">{[['color','Color'],['mono','Mono'],['reverse','Reverse']].map(([id,label])=><button key={id} className="action" aria-pressed={appearance===id} onClick={()=>setAppearance(id)}>{label}</button>)}</div>
  <label className="semantic-optical-toggle"><input type="checkbox" checked={optical} onChange={e=>setOptical(e.target.checked)}/> Use dedicated micro artwork at 16/24px where available ({MICRO_SUBJECTS.length} studies)</label>
  <div className="semantic-proof" data-appearance={appearance} data-unlabeled={unlabeled}>{references.map(([id,label],i)=>{const src=sources['./semantic-icons/'+id+'.svg'];return <div className="semantic-row" key={id}><img src={src} width="64" height="64" alt="" /><div><strong>{unlabeled?'Study '+(i+1):label}</strong>{!unlabeled&&<small>{policy.motifs[id]}</small>}</div><div className="semantic-sizes">{[16,24,32,48].map(n=><div key={n}><img data-proof-role={proofRole(id,n,optical)} src={proofRole(id,n,optical)==='micro'?microSources['./semantic-micro/'+id+'.svg']:src} width={n} height={n} alt=""/><small>{n}px</small></div>)}</div></div>;})}</div>
  <p className="muted collection-review">Instructional vector studies only. Not canonical artwork or an approval decision. Browser’s approved Prism Tabs v5 is unchanged; the source SVGs remain separate from the primitive-based Foundry editor. Hide labels to assess meaning; this is not a blinded recognition study or certification.</p>
 <SemanticInventory/>
 </section>;
}
