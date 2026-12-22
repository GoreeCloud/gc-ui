import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const dir=new URL('../src/correction-icons/',import.meta.url);
test('priority correction artwork is separate, flat and complete for each draft pair',()=>{
 const ids=['ai-chatroom','messenger','tv-launcher'];
 assert.deepEqual(readdirSync(dir).sort(),ids.flatMap(id=>[id+'-micro.svg',id+'.svg']).sort());
 const geometry=new Set();
 for(const id of ids)for(const suffix of ['','-micro']){
  const s=readFileSync(new URL(id+suffix+'.svg',dir),'utf8');
  assert.match(s,/viewBox="0 0 100 100"/);
  assert.doesNotMatch(s,/<(?:script|text|image|filter|linearGradient|radialGradient)|href=|url\(/i);
  const d=[...s.matchAll(/\bd="([^"]+)"/g)].map(m=>m[1]).join(';');
  assert.ok(d&&!geometry.has(d));geometry.add(d);
 }
});
