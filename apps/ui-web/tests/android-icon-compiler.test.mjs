import {test} from 'node:test';
import assert from 'node:assert/strict';
import {androidArtwork,compileAndroidKit,DENSITIES} from '../src/android-icon-compiler.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
import {createHash} from 'node:crypto';
function pngHeader(n){const a=new Uint8Array(33),v=new DataView(a.buffer);a.set([137,80,78,71,13,10,26,10]);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,n);v.setUint32(20,n);return a;}
function unpack(a){const v=new DataView(a.buffer),d=new TextDecoder(),m=new Map();let p=0;while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),s=p+30+n;m.set(d.decode(a.slice(p+30,s)),a.slice(s,s+z));p=s+z;}return m;}
test('Android layers use bounded composition and explicit background',()=>{
 const a=androidArtwork(INITIAL,{background:'#abcdef'});
 assert.match(a.foreground,/viewBox="0 0 108 108"/);
 assert.match(a.foreground,/fill="#3559d5"/);
 assert.doesNotMatch(a.foreground,/#abcdef/);
 assert.match(a.monochrome,/fill="#000000"/);
 assert.match(a.legacy,/viewBox="0 0 48 48"/);
 assert.match(a.legacy,/fill="#abcdef"/);
 assert.throws(()=>androidArtwork(INITIAL,{background:'url(x)'}));
 assert.throws(()=>androidArtwork([]));
});
test('Android kit produces density resources, qualified XML and verified hashes',async()=>{
 const progress=[],sizes=[];
 const zip=await compileAndroidKit(INITIAL,{rasterize:async(svg,n)=>{sizes.push(n);return pngHeader(n);},progress:x=>progress.push(x)});
 const f=unpack(zip),read=n=>new TextDecoder().decode(f.get(n));
 assert.equal(f.size,20);
 assert.deepEqual(progress,DENSITIES.map(d=>d[0]));
 assert.deepEqual(sizes,DENSITIES.flatMap(([,n])=>[108*n,108*n,48*n]));
 assert.doesNotMatch(read('res/mipmap-anydpi-v26/gc_candidate_launcher.xml'),/<monochrome/);
 assert.match(read('res/mipmap-anydpi-v33/gc_candidate_launcher.xml'),/@drawable\/gc_candidate_monochrome/);
 const m=JSON.parse(read('manifest.json'));assert.equal(m.files.length,19);
 for(const a of m.files)assert.equal(createHash('sha256').update(f.get(a.name)).digest('hex'),a.sha256);
 await assert.rejects(compileAndroidKit(INITIAL,{rasterize:async()=>pngHeader(1)}),/dimensions/);
});
