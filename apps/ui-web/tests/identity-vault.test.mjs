import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serializeVault,parseVault,VAULT_BYTES} from '../src/identity-vault.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
import {WORDMARK_DEFAULT} from '../src/wordmark-model.mjs';
const draft={master:INITIAL,micro:[{id:1,kind:'circle',x:50,y:50,size:60,color:'#123456',cutout:{x:0,y:0,radius:.3}}],lettering:{...WORDMARK_DEFAULT,text:'AVA',layout:'stacked',pairSpacing:[10,-20]},settings:{mono:false,androidBackground:'#ABCDEF',appleBackground:'#18233d'}};
test('vault combines independently versioned sources and canonical export options',()=>{
 const encoded=serializeVault(draft),obj=JSON.parse(encoded),decoded=parseVault(encoded);
 assert.equal(obj.master.version,1);assert.equal(obj.micro.version,3);assert.equal(obj.lettering.version,2);
 assert.equal(obj.disposition,'draft-not-approved');assert.equal(decoded.settings.androidBackground,'#abcdef');
 assert.deepEqual(decoded.lettering,draft.lettering);assert.equal(decoded.micro[0].cutout.radius,.3);
 assert.equal(serializeVault(decoded),encoded);assert.equal(draft.settings.androidBackground,'#ABCDEF');
 assert.deepEqual(parseVault(serializeVault({...draft,micro:[]})).micro,[]);
});
test('vault rejects malformed or elevated disposition and invalid nested data before restoration',()=>{
 const base=JSON.parse(serializeVault(draft));
 for(const patch of [{version:2},{disposition:'approved'},{extra:true},{settings:{...base.settings,mono:'true'}},{master:{...base.master,layers:[{...base.master.layers[0],color:'url(x)'}]}},{micro:{...base.micro,layers:[]}},{lettering:{...base.lettering,version:1}}])
  assert.throws(()=>parseVault(JSON.stringify({...base,...patch})));
 assert.throws(()=>parseVault(' '.repeat(VAULT_BYTES+1)));
 assert.throws(()=>serializeVault({...draft,lettering:{...draft.lettering,text:''}}));
});
