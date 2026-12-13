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
