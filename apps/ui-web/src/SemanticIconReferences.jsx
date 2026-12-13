import React,{useState} from 'react';
import notes from './semantic-icons/notes.svg?url';
import tasks from './semantic-icons/tasks.svg?url';
import messenger from './semantic-icons/messenger.svg?url';
import chat from './semantic-icons/ai-chatroom.svg?url';
import policy from '../../../registry/application-icon-semantics.v1.json';
const references=[['notes','Notes',notes],['tasks','Tasks',tasks],['messenger','Messenger',messenger],['ai-chatroom','AI Chatroom',chat]];
export default function SemanticIconReferences(){
 const [appearance,setAppearance]=useState('color');
 return <section className="semantic-references" aria-labelledby="semantic-title">
  <h3 id="semantic-title">Purpose before decoration</h3>
  <p>Every application icon must visibly resemble the product or its primary function. Recognition without labels or color is mandatory.</p>
  <div className="collection-controls" aria-label="Semantic reference appearance">{[['color','Color'],['mono','Mono'],['reverse','Reverse']].map(([id,label])=><button key={id} className="action" aria-pressed={appearance===id} onClick={()=>setAppearance(id)}>{label}</button>)}</div>
  <div className="semantic-proof" data-appearance={appearance}>{references.map(([id,label,src])=><div className="semantic-row" key={id}><img src={src} width="64" height="64" alt="" /><div><strong>{label}</strong><small>{policy.motifs[id]}</small></div><div className="semantic-sizes">{[16,24,32].map(n=><div key={n}><img src={src} width={n} height={n} alt=""/><small>{n}px</small></div>)}</div></div>)}</div>
  <p className="muted collection-review">Instructional vector studies only. Not canonical artwork or an approval decision; the source SVGs remain separate from the primitive-based Foundry editor.</p>
 </section>;
}
