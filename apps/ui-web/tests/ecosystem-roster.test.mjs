import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rosterRows,suiteRows,filterRoster} from '../src/ecosystem-roster.mjs';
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
