import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WORDMARK_DEFAULT,validateWordmark,wordmarkGeometry,wordmarkSvg,serializeWordmark,parseWordmark} from '../src/wordmark-model.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
test('lettering emits deterministic outline paths, not live text or external font dependencies',()=>{
 const svg=wordmarkSvg(WORDMARK_DEFAULT);
 assert.equal(svg,wordmarkSvg(WORDMARK_DEFAULT));
 assert.equal((svg.match(/<path /g)||[]).length,10);
 assert.doesNotMatch(svg,/<text|font-family|href=|<image|<script|url\(/);
 assert.ok(wordmarkGeometry({...WORDMARK_DEFAULT,tracking:50}).width>wordmarkGeometry(WORDMARK_DEFAULT).width);
 assert.notEqual(wordmarkSvg({...WORDMARK_DEFAULT,weight:'regular'}),svg);
});
test('horizontal lockup includes current symbol without modifying its source',()=>{
 const before=JSON.stringify(INITIAL),v={...WORDMARK_DEFAULT,layout:'horizontal'};
 const svg=wordmarkSvg(v,INITIAL);
 assert.match(svg,/translate\(25 25\)/);
 assert.match(svg,/fill="#3559d5"/);
 assert.equal(JSON.stringify(INITIAL),before);
 assert.throws(()=>wordmarkSvg(v,[]));
});
test('editable settings round trip and unsupported inputs fail closed',()=>{
 const v={...WORDMARK_DEFAULT,text:' North & Co. ',color:'#ABCDEF',tracking:30};
 assert.deepEqual(parseWordmark(serializeWordmark(v)),{...v,text:'North & Co.',color:'#abcdef'});
 for(const change of [{text:'<script>'},{text:'你好'},{text:'   '},{text:'X'.repeat(41)},{color:'url(x)'},{tracking:101},{weight:'other'},{layout:'other'}])assert.throws(()=>validateWordmark({...v,...change}));
 assert.throws(()=>parseWordmark('{"version":2}'));
 assert.throws(()=>parseWordmark(' '.repeat(16385)));
});
test('individual gaps shift subsequent outlines and preserve prior letters',()=>{
 const v={...WORDMARK_DEFAULT,text:'AVA'};
 const plain=wordmarkGeometry(v),adjusted=wordmarkGeometry({...v,pairSpacing:[100,-50]});
 assert.equal(adjusted.paths[0].x,plain.paths[0].x);
 assert.ok(Math.abs(adjusted.paths[1].x-plain.paths[1].x-10)<1e-5);
 assert.ok(Math.abs(adjusted.paths[2].x-plain.paths[2].x-5)<1e-5);
 for(const pairSpacing of [[1],[1,151],[1,-101],[1,0.5],null])assert.throws(()=>validateWordmark({...v,pairSpacing}));
 assert.equal(JSON.parse(serializeWordmark({...v,pairSpacing:[0,0]})).version,1);
 const saved=serializeWordmark({...v,pairSpacing:[100,-50]});
 assert.equal(JSON.parse(saved).version,2);
 assert.deepEqual(parseWordmark(saved).pairSpacing,[100,-50]);
 assert.throws(()=>parseWordmark(saved.replace('"version": 2','"version": 1')));
});
test('stacked lockup uses a centered symbol above outlined text',()=>{
 const v={...WORDMARK_DEFAULT,layout:'stacked'},svg=wordmarkSvg(v,INITIAL);
 const [,w,h]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
 assert.ok(Number(w)>150&&Number(h)>175);
 assert.match(svg,/translate\(25 25\)/);
 assert.doesNotMatch(svg,/<text|font-family|href=/);
 assert.equal(JSON.parse(serializeWordmark(v)).version,2);
 assert.equal(parseWordmark(serializeWordmark(v)).layout,'stacked');
 assert.throws(()=>wordmarkSvg(v,[]));
});
