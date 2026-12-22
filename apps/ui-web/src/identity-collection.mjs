import {WORDMARK_DEFAULT} from './wordmark-model.mjs';
import {serializeVault,parseVault} from './identity-vault.mjs';
const make=(id,kind,x,y,size,color,extra={})=>({id,kind,x,y,size,color,...extra});
const notes='#6243a6',ink='#403071';
// Original exploratory construction studies, not canonical brand assets.
const candidates=[
 {id:'notes-index-leaf',product:'notes',name:'Index Leaf',wordmark:'GoreeCloud Notes',purpose:'A writing surface with a protruding index tab and a punched reference opening.',palette:[notes,ink],background:'#eee6fc',master:[
  make(1,'rect',47,48,60,notes,{detail:20,cutout:{x:-.29,y:-.34,radius:.25}}),
  make(2,'rect',71,72,22,ink,{detail:18})
 ],micro:[
  make(1,'rect',46,46,64,notes,{detail:20,cutout:{x:-.23,y:-.25,radius:.31}}),
  make(2,'rect',72,72,24,ink,{detail:20})
 ],review:'Correction required: the punched opening survives small sizes, but the silhouette can read as a tag rather than a writing surface.'},
 {id:'notes-margin-fold',product:'notes',name:'Margin Fold',wordmark:'GoreeCloud Notes',purpose:'Two offset paper shapes form a stepped margin and an open circular counter.',palette:[notes,ink],background:'#eee6fc',master:[
  make(1,'rect',65,36,42,ink,{detail:15}),
  make(2,'rect',40,61,54,notes,{detail:15,cutout:{x:-.28,y:.18,radius:.32}})
 ],micro:[
  make(1,'rect',65,36,42,ink,{detail:15}),
  make(2,'rect',40,61,54,notes,{detail:15,cutout:{x:-.28,y:.18,radius:.37}})
 ],review:'Correction required: preserve the complete counter in overlap; the stepped silhouette still needs a more distinctive writing cue.'}
];
export const COLLECTION=Object.freeze(candidates.map(c=>Object.freeze({
 id:c.id,product:c.product,name:c.name,purpose:c.purpose,palette:Object.freeze(c.palette),review:c.review,disposition:'draft-not-approved'
})));
export function candidateWorkspace(id){
 const c=candidates.find(x=>x.id===id);if(!c)throw Error('Unknown identity candidate');
 return parseVault(serializeVault({master:c.master,micro:c.micro,lettering:{...WORDMARK_DEFAULT,text:c.wordmark,color:c.palette[0],layout:'horizontal'},settings:{mono:false,androidBackground:c.background,appleBackground:c.background}}));
}
