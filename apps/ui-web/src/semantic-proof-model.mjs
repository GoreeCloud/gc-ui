import policy from '../../../registry/application-icon-semantics.v1.json' with {type:'json'};
import subjects from '../../../registry/application-icon-product-subjects.v1.json' with {type:'json'};
import atlas from '../../../lab/identity-atlas-snapshot.json' with {type:'json'};
export const MICRO_SUBJECTS=Object.freeze(['ai-chatroom','calendar','gallery','keyboard','system-manager','tasks']);
export const proofRole=(id,size,enabled=true)=>enabled&&size<=24&&MICRO_SUBJECTS.includes(id)?'micro':'master';
// Inventory is a pinned source snapshot, not a current visual or approval determination.
export const INVENTORY_REVISION=atlas.revision;
export function semanticInventory(){
 const entries=atlas.products.map(p=>{
  const asset=p.assets.find(a=>a.role==='app-icon');
  const subject=p.id==='browser-mobile'?'browser':p.id;
  const definition=subjects.products[p.id];
  const matches=definition&&subjects.sourceRevision===atlas.revision&&definition.assetSha256===asset?.sha256&&definition.assetPath===asset?.path;
  return {id:p.id,subject:policy.motifs[subject]??definition?.subject??null,path:asset?.path??null,source:asset?.sourceStatus??'not-found',gradient:asset?.gradient??null,semanticStatus:'unreviewed',handling:matches?definition.handling:null,inspection:matches?definition.inspection:null};
 });
 return entries;
}
