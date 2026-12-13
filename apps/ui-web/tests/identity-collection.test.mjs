import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COLLECTION,candidateWorkspace} from '../src/identity-collection.mjs';
import {serializeVault,parseVault} from '../src/identity-vault.mjs';
import {serializeSvg,selectionBounds} from '../src/foundry-model.mjs';
test('candidate studies are distinct editable draft workspaces with micro marks',()=>{
 const ids=new Set(),silhouettes=new Set();
 for(const c of COLLECTION){
  assert.equal(c.disposition,'draft-not-approved');assert.ok(!ids.has(c.id));ids.add(c.id);
  const w=candidateWorkspace(c.id),serialized=serializeVault(w);
  assert.deepEqual(parseVault(serialized),w);
  assert.equal(JSON.parse(serialized).disposition,'draft-not-approved');
  for(const s of [w.master,w.micro]){
   assert.ok(s.length);assert.deepEqual([...new Set(s.map(x=>x.color))].sort(),[...c.palette].sort());
   const b=selectionBounds(s,s.map(x=>x.id));assert.ok(b.left>=0&&b.right<=100&&b.top>=0&&b.bottom<=100);
   assert.doesNotMatch(serializeSvg(s),/<text|<image|<script|gradient|href=/);
  }
  const mono=serializeSvg(w.master,true);assert.ok(!silhouettes.has(mono));silhouettes.add(mono);
  w.master[0].color='#abcdef';assert.equal(serializeVault(candidateWorkspace(c.id)),serialized);
 }
 assert.throws(()=>candidateWorkspace('unknown'));
});
