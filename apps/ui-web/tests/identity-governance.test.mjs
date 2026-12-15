import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REVIEW_DIMENSIONS,assessReview,createReview,verifyReview,REVIEW_BYTES} from '../src/identity-governance.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
import {WORDMARK_DEFAULT} from '../src/wordmark-model.mjs';
const snapshot={master:INITIAL,micro:[],lettering:WORDMARK_DEFAULT,settings:{mono:false,androidBackground:'#18233d',appleBackground:'#18233d'}};
const meta={productId:'synthetic-test',assetRevision:'r1',reviewer:'Test fixture',reviewDate:'2026-12-13',findings:'Synthetic evidence only'};
const rows=()=>REVIEW_DIMENSIONS.map(d=>({id:d.id,score:2,evidence:'Test fixture reference'}));
test('review gates follow registry: missing evidence and weak dimensions cannot average away',()=>{
 const r=rows();
 assert.equal(assessReview(r).outcome,'ready-for-external-review');
 r[0].score=1;r[1].score=3;
 assert.equal(assessReview(r).outcome,'correction-required');
 r[0].score='na';r[0].evidence='';
 assert.equal(assessReview(r).outcome,'not-adequately-audited');
 r[0].evidence='Not applicable to fixture';
 assert.equal(assessReview(r).outcome,'not-adequately-audited');
 r[0].score=2;r[1].score='na';r[1].evidence='Not applicable to fixture';
 assert.equal(assessReview(r).outcome,'ready-for-external-review');
 assert.equal(assessReview(r.map(x=>({...x,score:'na'}))).outcome,'not-adequately-audited');
 assert.throws(()=>assessReview(r.slice(1)));
});
test('review record binds canonical workspace and detects modified geometry or forged outcome',async()=>{
 const record=await createReview(snapshot,meta,rows());
 assert.equal(record.disposition,'draft-not-approved');
 assert.match(record.assetSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(await verifyReview(JSON.stringify(record)),record);
 const changed=structuredClone(record);changed.workspace.master.layers[0].color='#abcdef';
 await assert.rejects(verifyReview(JSON.stringify(changed)),/hash or outcome/);
 await assert.rejects(verifyReview(JSON.stringify({...record,outcome:'approved'})),/hash or outcome/);
 await assert.rejects(verifyReview(JSON.stringify({...record,disposition:'approved'})),/Unsupported/);
 await assert.rejects(verifyReview(' '.repeat(REVIEW_BYTES+1)),/256 KiB/);
 await assert.rejects(createReview(snapshot,{...meta,reviewDate:'2026-02-30'},rows()),/date/);
});

test('legacy records verify as historical evidence without satisfying current purpose gate',async()=>{
 const r=rows();r[0].score='na';r[0].evidence='Legacy rationale';
 const current=await createReview(snapshot,meta,r);
 assert.equal(current.registryRevision,'1.2');
 assert.equal(current.outcome,'not-adequately-audited');
 const legacy={...current,registryRevision:'1.1',outcome:'ready-for-external-review'};
 assert.deepEqual(await verifyReview(JSON.stringify(legacy)),legacy);
 await assert.rejects(verifyReview(JSON.stringify({...current,outcome:'ready-for-external-review'})),/hash or outcome/);
});
