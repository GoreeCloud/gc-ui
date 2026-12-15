import registry from '../../../registry/flat-identity-review.v1.json' with {type:'json'};
import {serializeVault,parseVault} from './identity-vault.mjs';
import {sha256} from './icon-compiler.mjs';
export const REVIEW_DIMENSIONS=Object.freeze(registry.dimensions.map(d=>Object.freeze({...d})));
export const REVIEW_BYTES=256*1024;
const enc=new TextEncoder();
const fields=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
function bounded(s,n,required=false){
 if(typeof s!=='string'||s.length>n||(required&&!s.trim()))throw Error('Invalid or missing review metadata');
 return s.trim();
}
function assessRevision(rows,revision){
 if(!Array.isArray(rows)||rows.length!==REVIEW_DIMENSIONS.length)throw Error('Invalid review dimensions');
 const canonical=REVIEW_DIMENSIONS.map((d,i)=>{
  const r=rows[i];
  if(!fields(r,['id','score','evidence'])||r.id!==d.id||![null,0,1,2,3,'na'].includes(r.score))throw Error('Invalid review dimension');
  return {id:d.id,score:r.score,evidence:bounded(r.evidence,1000)};
 });
 const missing=canonical.some(r=>r.score===null||!r.evidence||(revision!=='1.1'&&registry.requiredApplicableDimensions.includes(r.id)&&r.score==='na'));
 const corrections=canonical.some(r=>typeof r.score==='number'&&r.score<registry.minimumApplicableScore);
 const applicable=canonical.some(r=>typeof r.score==='number');
 return {rows:canonical,outcome:corrections?'correction-required':missing||!applicable?'not-adequately-audited':'ready-for-external-review'};
}
export function assessReview(rows){return assessRevision(rows,registry.revision);}
async function createRevisionReview(snapshot,metadata,rows,revision){
 const workspace=serializeVault(snapshot);
 const review=assessRevision(rows,revision);
 const productId=bounded(metadata.productId,80,true),assetRevision=bounded(metadata.assetRevision,80,true),reviewer=bounded(metadata.reviewer,120,true),reviewDate=bounded(metadata.reviewDate,10,true);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(reviewDate)||!Number.isFinite(Date.parse(reviewDate))||new Date(reviewDate).toISOString().slice(0,10)!==reviewDate)throw Error('Invalid review date');
 return {format:'goreecloud-identity-review',version:1,registryRevision:revision,disposition:'draft-not-approved',productId,assetRevision,reviewer,reviewDate,findings:bounded(metadata.findings,2000),assetSha256:await sha256(enc.encode(workspace)),workspace:JSON.parse(workspace),...review};
}
export async function createReview(snapshot,metadata,rows){return createRevisionReview(snapshot,metadata,rows,registry.revision);}
export async function verifyReview(text){
 if(typeof text!=='string'||enc.encode(text).length>REVIEW_BYTES)throw Error('Review exceeds 256 KiB');
 let d;try{d=JSON.parse(text);}catch{throw Error('Invalid review JSON');}
 if(!fields(d,['format','version','registryRevision','disposition','productId','assetRevision','reviewer','reviewDate','findings','assetSha256','workspace','rows','outcome'])||d.format!=='goreecloud-identity-review'||d.version!==1||![registry.revision,'1.1'].includes(d.registryRevision)||d.disposition!=='draft-not-approved')throw Error('Unsupported review or disposition');
 const expected=await createRevisionReview(parseVault(JSON.stringify(d.workspace)),d,d.rows,d.registryRevision);
 if(expected.assetSha256!==d.assetSha256||expected.outcome!==d.outcome)throw Error('Review hash or outcome does not match');
 return expected;
}
