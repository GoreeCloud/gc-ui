import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {appleArtwork,compileAppleKit,MAC_POINTS} from '../src/apple-icon-compiler.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
function png(n,color=2){const a=new Uint8Array(33),v=new DataView(a.buffer);a.set([137,80,78,71,13,10,26,10]);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,n);v.setUint32(20,n);a[24]=8;a[25]=color;return a;}
function unpack(a){const v=new DataView(a.buffer),d=new TextDecoder(),m=new Map();let p=0;while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),s=p+30+n;m.set(d.decode(a.slice(p+30,s)),a.slice(s,s+z));p=s+z;}return m;}
test('Apple bitmap artwork fits centered geometry on explicit opaque background',()=>{
 const svg=appleArtwork(INITIAL,{background:'#abcdef'});
 assert.match(svg,/width="100" height="100" fill="#abcdef"/);
 assert.match(svg,/translate\(50 50\) scale\(/);
 assert.match(appleArtwork(INITIAL,{mono:true}),/fill="#000000"/);
 assert.throws(()=>appleArtwork(INITIAL,{background:'url(x)'}));assert.throws(()=>appleArtwork([]));
});
test('Apple asset catalog references every correct slot and rejects alpha PNG',async()=>{
 const progress=[];
 const files=unpack(await compileAppleKit(INITIAL,{rasterize:async(svg,n)=>png(n),progress:n=>progress.push(n)}));
 const read=n=>JSON.parse(new TextDecoder().decode(files.get(n)));
 const root='Assets.xcassets/',ios=root+'GCandidateIOS.appiconset/',mac=root+'GCandidateMac.appiconset/';
 assert.equal(files.size,16);
 assert.deepEqual(read(ios+'Contents.json').images,[{filename:'icon-1024.png',idiom:'universal',platform:'ios',size:'1024x1024'}]);
 const slots=read(mac+'Contents.json').images;
 assert.equal(slots.length,10);
 for(const n of MAC_POINTS)for(const s of [1,2]){
  const entry=slots.find(x=>x.size===n+'x'+n&&x.scale===s+'x');
  assert.equal(entry.idiom,'mac');const v=new DataView(files.get(mac+entry.filename).buffer);assert.equal(v.getUint32(16),n*s);
 }
 assert.equal(new Set(progress).size,progress.length);
 const m=read('manifest.json');assert.equal(m.files.length,15);
 for(const f of m.files)assert.equal(createHash('sha256').update(files.get(f.name)).digest('hex'),f.sha256);
 await assert.rejects(compileAppleKit(INITIAL,{rasterize:async(s,n)=>png(n,6)}),/without alpha/);
});
