import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {rosterRows} from '../src/ecosystem-roster.mjs';
const dir=new URL('../src/current-client-icons/',import.meta.url);
test('draft artwork is restricted to verified client gaps and has separate optical sources',()=>{
 const gaps=rosterRows().filter(r=>r.clientIdentity?.status==='client-gap').map(r=>r.id).sort();
 assert.deepEqual(gaps,['gif','memos']);
 assert.deepEqual(readdirSync(dir).sort(),gaps.flatMap(id=>[id+'.svg',id+'-micro.svg']).sort());
 const shapes=new Set();
 for(const file of readdirSync(dir)){
  const s=readFileSync(new URL(file,dir),'utf8');
  assert.match(s,/viewBox="0 0 100 100"/);
  assert.doesNotMatch(s,/<(?:script|text|image|filter|linearGradient|radialGradient)|href=|url\(/i);
  const d=[...s.matchAll(/\bd="([^"]+)"/g)].map(m=>m[1]).join(';');
  assert.ok(d&&!shapes.has(d));shapes.add(d);
 }
});
