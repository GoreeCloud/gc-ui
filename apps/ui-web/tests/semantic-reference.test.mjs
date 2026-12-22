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

import {MICRO_SUBJECTS,proofRole,semanticInventory,INVENTORY_REVISION} from '../src/semantic-proof-model.mjs';
test('micro studies are independently sourced and routed only to 16/24px proofs',()=>{
 const microDir=new URL('../src/semantic-micro/',import.meta.url);
 assert.deepEqual(readdirSync(microDir).map(x=>x.replace('.svg','')).sort(),[...MICRO_SUBJECTS].sort());
 for(const id of Object.keys(policy.motifs)){
  for(const size of [16,24,32,48,64]){
   assert.equal(proofRole(id,size),MICRO_SUBJECTS.includes(id)&&size<=24?'micro':'master');
   assert.equal(proofRole(id,size,false),'master');
  }
  if(MICRO_SUBJECTS.includes(id)){
   const svg=readFileSync(new URL(id+'.svg',microDir),'utf8');
   assert.notEqual(svg,readFileSync(new URL(id+'.svg',dir),'utf8'));
   assert.match(svg,/viewBox="0 0 100 100"/);
   assert.doesNotMatch(svg,/<(?:text|image|script|filter|linearGradient|radialGradient)|href=|url\(/i);
  }
 }
});
test('pinned canonical inventory never claims recognition or approval',()=>{
 const rows=semanticInventory();
 assert.match(INVENTORY_REVISION,/^[a-f0-9]{40}$/);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.ok(rows.every(r=>r.semanticStatus==='unreviewed'));
 assert.equal(rows.find(r=>r.id==='browser').path,null);
 assert.equal(rows.find(r=>r.id==='browser-mobile').subject,policy.motifs.browser);
 assert.ok(rows.some(r=>r.gradient===true));
 assert.ok(rows.every(r=>r.subject));
 assert.equal(rows.filter(r=>r.inspection).length,21);
 assert.equal(rows.filter(r=>r.inspection?.assessment==='correction-required').length,3);
 assert.equal(rows.filter(r=>r.handling==='approved-mark-preserve').length,13);
});

test('product-specific visual findings are pinned to the exact inventory source bytes',()=>{
 const definitions=JSON.parse(readFileSync(new URL('../../../registry/application-icon-product-subjects.v1.json',import.meta.url),'utf8'));
 const atlas=JSON.parse(readFileSync(new URL('../../../lab/identity-atlas-snapshot.json',import.meta.url),'utf8'));
 assert.equal(definitions.sourceRevision,atlas.revision);
 assert.equal(definitions.disposition,'review-subjects-not-asset-approval');
 for(const [id,d] of Object.entries(definitions.products)){
  const assets=atlas.products.find(p=>p.id===id).assets,asset=assets.find(a=>a.role==='app-icon')??assets.find(a=>a.role==='symbol');
  assert.equal(d.assetPath,asset.path);assert.equal(d.assetSha256,asset.sha256);
  assert.match(d.briefSha256,/^[a-f0-9]{64}$/);
  assert.equal(d.inspection.independentRecognition,'pending');
 }
});

test('all direct canonical assets and the shared Browser source have pinned preliminary findings',()=>{
 const findings=JSON.parse(readFileSync(new URL('../../../registry/canonical-icon-visual-findings.v1.json',import.meta.url),'utf8'));
 const atlas=JSON.parse(readFileSync(new URL('../../../lab/identity-atlas-snapshot.json',import.meta.url),'utf8'));
 assert.equal(findings.sourceRevision,atlas.revision);
 assert.equal(Object.keys(findings.products).length,13);
 for(const [id,r] of Object.entries(findings.products)){
  const a=atlas.products.find(p=>p.id===id).assets.find(a=>a.role==='app-icon');
  assert.equal(r.assetSha256,a.sha256);assert.equal(r.assetPath,a.path);
  assert.equal(r.inspection.independentRecognition,'pending');
 }
 const rows=semanticInventory(),desktop=rows.find(r=>r.id==='browser'),mobile=rows.find(r=>r.id==='browser-mobile');
 assert.equal(desktop.sharedSource,'browser-mobile');assert.deepEqual(desktop.inspection,mobile.inspection);
 assert.equal(desktop.path,null);
});

test('historical asset presence never establishes current product scope',()=>{
 const rows=semanticInventory();
 assert.equal(rows.filter(r=>r.lifecycle.state==='repository-backed').length,9);
 assert.equal(rows.filter(r=>!['repository-backed','monorepo-backed'].includes(r.lifecycle.state)).length,11);
 assert.equal(rows.find(r=>r.id==='system-manager').lifecycle.state,'monorepo-backed');
 assert.equal(rows.find(r=>r.id==='cli-adm').lifecycle.state,'consolidated');
 for(const id of ['messenger','tv-launcher','notes'])assert.equal(rows.find(r=>r.id===id).lifecycle.state,'unverified');
});
