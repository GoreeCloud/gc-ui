import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitArtwork,centerByMass} from '../src/identity-refinement.mjs';
import {selectionBounds,INITIAL} from '../src/foundry-model.mjs';
test('fit uses centered conservative envelope while preserving paint and source geometry',()=>{
 const original=JSON.stringify(INITIAL);
 for(const target of [64,76,88]){
  const result=fitArtwork(INITIAL,target),b=selectionBounds(result,result.map(s=>s.id));
  assert.ok(Math.max(b.right-b.left,b.bottom-b.top)<=target+1e-6);
  assert.ok(Math.abs((b.left+b.right)/2-50)<1);
  assert.ok(Math.abs((b.top+b.bottom)/2-50)<1);
  assert.deepEqual(result.map(s=>s.color),INITIAL.map(s=>s.color));
 }
 assert.equal(JSON.stringify(INITIAL),original);
 assert.throws(()=>fitArtwork(INITIAL,90));
 assert.throws(()=>fitArtwork([{id:1,kind:'circle',x:5,y:5,size:8,color:'#123456'},{id:2,kind:'circle',x:90,y:90,size:8,color:'#123456'}],64),/size limits/);
});
test('alpha center correction translates without resizing and limits movement as one unit',()=>{
 const s=[{id:1,kind:'circle',x:20,y:20,size:20,color:'#123456'}];
 const r=centerByMass(s,{x:20,y:20});
 assert.deepEqual(r,{shapes:[{...s[0],x:50,y:50}],limited:false});
 const limited=centerByMass(s,{x:100,y:100});
 assert.equal(limited.shapes[0].x,10);assert.equal(limited.limited,true);
 assert.throws(()=>centerByMass(s,null));
});
