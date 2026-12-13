import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyLibrary,parseLibrary,serializeLibrary,addCheckpoint,renameCheckpoint,removeCheckpoint,writeLibrary,LIBRARY_KEY,LIBRARY_LIMIT,LIBRARY_BYTES} from '../src/identity-library.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
import {WORDMARK_DEFAULT} from '../src/wordmark-model.mjs';
const snapshot={master:INITIAL,micro:[],lettering:WORDMARK_DEFAULT,settings:{mono:false,androidBackground:'#18233d',appleBackground:'#18233d'}};
const add=(l,id='one',name='First')=>addCheckpoint(l,{id,name,created:123,snapshot});
test('named checkpoints preserve independent snapshots and round trip',()=>{
 const l=add(emptyLibrary(),'one',' First '),next=add(l,'two','Second');
 assert.equal(l.entries.length,1);assert.equal(l.entries[0].name,'First');
 assert.deepEqual(parseLibrary(serializeLibrary(next)),next);
 const renamed=renameCheckpoint(next,'one','Revised name');
 assert.deepEqual(renamed.entries[1].workspace,l.entries[0].workspace);
 assert.equal(removeCheckpoint(renamed,'two').entries.length,1);
 assert.equal(next.entries.length,2);
});
test('library rejects malformed, oversized, duplicate or elevated entries',()=>{
 const l=add(emptyLibrary());
 assert.throws(()=>add(l));
 assert.throws(()=>renameCheckpoint(l,'one',' '));
 assert.throws(()=>parseLibrary(' '.repeat(LIBRARY_BYTES+1)));
 assert.throws(()=>parseLibrary(JSON.stringify({...l,entries:[{...l.entries[0],workspace:{...l.entries[0].workspace,disposition:'approved'}}]})));
 let full=emptyLibrary();
 for(let n=0;n<LIBRARY_LIMIT;n++)full=add(full,'id-'+n);
 assert.throws(()=>add(full,'overflow'));
});
test('storage writes detect stale source and leave existing bytes on failure',()=>{
 let raw=null;const storage={getItem:k=>{assert.equal(k,LIBRARY_KEY);return raw;},setItem:(k,v)=>{raw=v;}};
 const next=add(emptyLibrary()),saved=writeLibrary(storage,null,next);
 assert.equal(raw,saved);
 assert.throws(()=>writeLibrary(storage,null,emptyLibrary()),/another tab/);
 assert.equal(raw,saved);
 storage.setItem=()=>{throw Error('Quota exceeded');};
 assert.throws(()=>writeLibrary(storage,saved,emptyLibrary()),/Quota/);
 assert.equal(raw,saved);
});
