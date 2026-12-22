import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rosterRows,suiteRows,filterRoster,lifecycleSummary} from '../src/ecosystem-roster.mjs';
test('source roster distinguishes repository, monorepo, development and stale catalog evidence',()=>{
 const rows=rosterRows(),suite=suiteRows();
 assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
 assert.equal(rows.find(x=>x.id==='system-manager').state,'monorepo-member');
 assert.equal(rows.find(x=>x.id==='app-store').maturity,'development-only');
 assert.equal(suite.find(x=>x.name==='GoreeCloud App Store').status,'recreated-source');
 assert.equal(suite.find(x=>x.name==='GoreeCloud Messenger').status,'source-unverified');
 assert.ok(rows.every(x=>x.identityScope==='review-needed'));
 assert.equal(filterRoster(rows,'application','memos')[0].id,'memos');
 assert.equal(filterRoster(rows,'platform','memos').length,0);
 assert.ok(rows.filter(x=>x.evidence).every(x=>/^[a-f0-9]{40}$/.test(x.evidence.blobSha)));
});

test('application maturity and review recommendations remain separate from authorization',()=>{
 const rows=rosterRows(),apps=rows.filter(x=>x.kind==='application');
 assert.equal(apps.length,26);
 assert.deepEqual(lifecycleSummary(),{'development-only':8,'planning-only':9,'development-preview':6,'unverified':2,'release-record':1});
 assert.equal(filterRoster(rows,'application','','review-now').length,7);
 assert.equal(filterRoster(rows,'application','','defer-client').length,17);
 assert.equal(filterRoster(rows,'application','','hold').length,2);
 assert.ok(apps.every(x=>x.subject&&x.evidence&&x.identityScope==='review-needed'));
 assert.equal(apps.find(x=>x.id==='keyboard').reviewPriority,'hold');
 assert.equal(apps.find(x=>x.id==='system-manager').maturity,'development-preview');
 assert.equal(apps.find(x=>x.id==='launcher').releaseEvidence.tag_name,'v0.20.3');
});

test('client identity evidence separates preserved masters, pending approval and actual packaging gaps',()=>{
 const rows=rosterRows();
 assert.equal(filterRoster(rows,'application','','approved-preserve').length,3);
 assert.equal(filterRoster(rows,'application','','visual-review-pending').length,2);
 assert.deepEqual(filterRoster(rows,'application','','client-gap').map(r=>r.id).sort(),['gif','memos']);
 assert.equal(rows.find(r=>r.id==='contacts').clientIdentity.sourceComparison,'exact-match');
 assert.equal(rows.find(r=>r.id==='github-access').clientIdentity.sourceComparison,'exact-match');
 for(const r of rows.filter(r=>r.clientIdentity)){
  assert.match(r.clientIdentity.client.revision,/^[a-f0-9]{40}$/);
  assert.match(r.clientIdentity.client.sha256,/^[a-f0-9]{64}$/);
  assert.equal(r.identityScope,'review-needed');
 }
});


test('excluded product source evidence is not retained in either registry',async()=>{
 const {readFile}=await import('node:fs/promises');
 const roster=JSON.parse(await readFile(new URL('../../../registry/ecosystem-source-roster.v1.json',import.meta.url),'utf8'));
 const clients=JSON.parse(await readFile(new URL('../../../registry/current-client-identity-evidence.v1.json',import.meta.url),'utf8'));
 const excluded=Object.keys(roster.scopeOverrides??{});
 assert.ok(excluded.length>0);
 for(const id of excluded){
  assert.deepEqual(Object.keys(roster.scopeOverrides[id]).sort(),['authority','status']);
  assert.equal(roster.repositories.some(r=>r.id===id),false);
  assert.equal(clients.records.some(r=>r.id===id),false);
 }
 assert.equal(roster.historicalRecords,undefined);
 assert.equal(clients.historicalRecords,undefined);
});
