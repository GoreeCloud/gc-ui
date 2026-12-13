import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const dir=new URL('../src/semantic-icons/',import.meta.url);
const policy=JSON.parse(readFileSync(new URL('../../../registry/application-icon-semantics.v1.json',import.meta.url),'utf8'));
test('every semantic subject has an independent flat vector reference',()=>{
 const files=readdirSync(dir).filter(x=>x.endsWith('.svg'));
 assert.deepEqual(files.map(n=>n.slice(0,-4)).sort(),Object.keys(policy.motifs).sort());
 const paths=new Set();
 for(const f of files){
  const svg=readFileSync(new URL(f,dir),'utf8');
  assert.match(svg,/viewBox="0 0 100 100"/);
  assert.doesNotMatch(svg,/<(?:text|image|script|filter|linearGradient|radialGradient)|href=|url\(/i);
  const geometry=[...svg.matchAll(/\bd="([^"]+)"/g)].map(m=>m[1]).join(';');
  assert.ok(geometry&&!paths.has(geometry));paths.add(geometry);
 }
});
