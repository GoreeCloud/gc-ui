import {test} from 'node:test';
import assert from 'node:assert/strict';
import {INITIAL,validate,normalize,geometry,serializeSvg,moveLayer} from '../src/foundry-model.mjs';
test('flat vector export deterministic, transparent, guide-free, and valid for all four primitives',()=>{
 const shapes=['rect','circle','diamond','ring'].map((kind,i)=>({...INITIAL[0],id:i+1,kind,x:50,y:50}));
 const svg=serializeSvg(shapes);
 assert.equal(svg,serializeSvg(shapes));
 assert.match(svg,/viewBox="0 0 100 100"/);assert.match(svg,/fill-rule="evenodd"/);
 assert.doesNotMatch(svg,/gradient|filter|script|href|stroke|opacity|url\(/i);
 assert.equal((serializeSvg(shapes,true).match(/fill="#000000"/g)||[]).length,4);
 assert.throws(()=>serializeSvg([]));
});
test('invalid paint, geometry, duplicate IDs and non-finite values fail closed',()=>{
 for(const patch of [{color:'url(x)'},{color:'" onclick="x'},{x:-1},{size:101},{size:NaN},{y:Infinity},{kind:'script'}])assert.throws(()=>serializeSvg([{...INITIAL[0],...patch}]));
 assert.throws(()=>validate([INITIAL[0],INITIAL[0]]));
 assert.throws(()=>validate(Array(25).fill(INITIAL[0])));
 assert.deepEqual(normalize({...INITIAL[0],size:90,x:2,y:98}),{...INITIAL[0],size:90,x:45,y:55});
});
test('layer order preserves data and respects bounds',()=>{
 const copy=moveLayer(INITIAL,1,1);
 assert.deepEqual(copy,[INITIAL[1],INITIAL[0]]);
 assert.equal(moveLayer(INITIAL,1,-1),INITIAL);
 assert.equal(moveLayer(INITIAL,99,1),INITIAL);
 assert.equal(geometry(INITIAL[1]).attrs['fill-rule'],'evenodd');
});
