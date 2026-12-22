import policy from '../../../registry/application-icon-semantics.v1.json' with {type:'json'};
import subjects from '../../../registry/application-icon-product-subjects.v1.json' with {type:'json'};
import visual from '../../../registry/canonical-icon-visual-findings.v1.json' with {type:'json'};
import scope from '../../../registry/identity-product-scope.v1.json' with {type:'json'};
import atlas from '../../../lab/identity-atlas-snapshot.json' with {type:'json'};
export const MICRO_SUBJECTS=Object.freeze(['calendar','gallery','keyboard','system-manager','tasks']);
export const proofRole=(id,size,enabled=true)=>enabled&&size<=24&&MICRO_SUBJECTS.includes(id)?'micro':'master';
// Inventory is a pinned source snapshot, not a current visual or approval determination.
export const INVENTORY_REVISION=atlas.revision;
export const SCOPE_DATE=scope.observedDate;
export function identityScope(id){return scope.atlasRevision===atlas.revision?scope.products[id]??{state:'unverified',evidence:'No current scope record.'}:{state:'unverified',evidence:'Scope must be reconciled with the changed inventory.'};}
export function semanticInventory(){
 const entries=atlas.products.map(p=>{
  const asset=p.assets.find(a=>a.role==='app-icon');
  const subject=p.id==='browser-mobile'?'browser':p.id;
  const definition=subjects.products[p.id];
  // A product can have an approved symbol before it has an app icon.
  const definedAsset=asset??p.assets.find(a=>a.role==='symbol');
  const shared=visual.sourceRevision===atlas.revision?visual.sharedSources[p.id]:null;
  const reviewAsset=shared?atlas.products.find(x=>x.id===shared)?.assets.find(a=>a.role==='app-icon'):asset;
  const record=visual.products[shared??p.id];
  const visualMatch=record&&visual.sourceRevision===atlas.revision&&record.assetPath===reviewAsset?.path&&record.assetSha256===reviewAsset?.sha256;
  const matches=definition&&subjects.sourceRevision===atlas.revision&&definition.assetSha256===definedAsset?.sha256&&definition.assetPath===definedAsset?.path;
  return {id:p.id,lifecycle:identityScope(p.id),subject:policy.motifs[subject]??definition?.subject??null,path:asset?.path??null,source:asset?.sourceStatus??'not-found',gradient:asset?.gradient??null,semanticStatus:'unreviewed',sharedSource:visualMatch?shared??null:null,handling:matches?definition.handling:visualMatch?record.handling:null,inspection:matches?definition.inspection:visualMatch?record.inspection:null};
 });
 return entries;
}
