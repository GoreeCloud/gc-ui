import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildPreview,PREVIEW_PROFILES} from '../src/identity-preview.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
test('preview reuses compiler fitting and keeps background out of foreground diagnostics',()=>{
 for(const [profile,p] of Object.entries(PREVIEW_PROFILES))for(const mask of p.masks){
  const r=buildPreview(INITIAL,{profile,mask,background:'#abcdef'});
  assert.match(r.composite,/fill="#abcdef"/);
  assert.doesNotMatch(r.masked,/#abcdef/);assert.doesNotMatch(r.unmasked,/#abcdef/);
  assert.match(r.masked,/clip-path="url\(#preview-clip\)"/);
  assert.doesNotMatch(r.unmasked,/clip-path/);
  assert.match(r.unmasked,profile==='android'?/viewBox="18 18 72 72"/:/viewBox="0 0 100 100"/);
 }
});
test('preview rejects unsupported configurations and empty artwork',()=>{
 for(const options of [{profile:'unknown'},{profile:'android',mask:'square'},{background:'url(x)'},{profile:'__proto__'}])assert.throws(()=>buildPreview(INITIAL,options));
 assert.throws(()=>buildPreview([]));
});
