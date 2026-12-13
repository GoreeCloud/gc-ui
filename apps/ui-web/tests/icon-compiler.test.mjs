import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {encodeIco,encodeZip,crc32,compileIconKit,ICON_SIZES,ICO_SIZES} from '../src/icon-compiler.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
const enc=new TextEncoder(),dec=new TextDecoder();
function pngHeader(size){
 const a=new Uint8Array(33),v=new DataView(a.buffer);
 a.set([137,80,78,71,13,10,26,10]);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,size);v.setUint32(20,size);a[24]=8;a[25]=6;return a;
}
// Header-only fixtures test container structure; real raster decoding is exercised in Chromium.
function entries(zip){
 const v=new DataView(zip.buffer,zip.byteOffset,zip.byteLength),files=new Map();
 let p=0;
 while(v.getUint32(p,true)===0x04034b50){
  const len=v.getUint16(p+26,true),z=v.getUint32(p+18,true),start=p+30+len;
  const name=dec.decode(zip.slice(p+30,start)),bytes=zip.slice(start,start+z);
  assert.equal(v.getUint32(p+14,true),crc32(bytes));files.set(name,bytes);p=start+z;
 }
 assert.equal(v.getUint32(p,true),0x02014b50);
 assert.equal(v.getUint32(zip.length-22,true),0x06054b50);
 assert.equal(v.getUint16(zip.length-12,true),files.size);
 assert.equal(v.getUint32(zip.length-6,true),p);
 return files;
}
test('ZIP local and central directory, CRC and bounded paths',()=>{
 assert.equal(crc32(enc.encode('123456789')),0xcbf43926);
 const files=[{name:'png/icon-16.png',bytes:pngHeader(16)},{name:'identity.svg',bytes:enc.encode('test')}];
 const zip=encodeZip(files);
 assert.deepEqual(encodeZip(files),zip);
 assert.deepEqual([...entries(zip).keys()],files.map(f=>f.name));
 for(const name of ['../escape','/absolute','a/../b','a//b'])assert.throws(()=>encodeZip([{name,bytes:enc.encode('x')}]));
 assert.throws(()=>encodeZip([files[0],files[0]]));
});
test('ICO directory points at each PNG and encodes 256px as zero',()=>{
 const images=ICO_SIZES.map(size=>({size,bytes:pngHeader(size)})),ico=encodeIco(images),v=new DataView(ico.buffer);
 assert.equal(v.getUint16(2,true),1);assert.equal(v.getUint16(4,true),6);
 for(const [i,{size,bytes}] of images.entries()){
  const p=6+16*i,offset=v.getUint32(p+12,true);
  assert.equal(ico[p],size===256?0:size);assert.equal(ico[p+1],ico[p]);
  assert.deepEqual(ico.slice(offset,offset+v.getUint32(p+8,true)),bytes);
 }
 assert.throws(()=>encodeIco([{size:32,bytes:pngHeader(16)}]));
 assert.throws(()=>encodeIco([{size:16,bytes:pngHeader(16)},{size:16,bytes:pngHeader(16)}]));
});
test('kit manifest accounts for every payload with exact SHA-256, and raster sizes are bounded',async()=>{
 const progress=[];
 const kit=await compileIconKit(INITIAL,false,{rasterize:async(svg,n)=>{assert.match(svg,/viewBox="0 0 100 100"/);return pngHeader(n);},progress:n=>progress.push(n)});
 assert.deepEqual(progress,ICON_SIZES);
 const files=entries(kit),manifest=JSON.parse(dec.decode(files.get('manifest.json')));
 assert.equal(files.size,14);assert.equal(manifest.disposition,'draft-not-approved');
 assert.deepEqual(manifest.pngSizes,ICON_SIZES);
 assert.deepEqual(manifest.icoSizes,ICO_SIZES);
 assert.equal(manifest.files.length,files.size-1);
 for(const f of manifest.files){const bytes=files.get(f.name);assert.equal(bytes.length,f.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);}
 await assert.rejects(compileIconKit(INITIAL,false,{rasterize:async()=>pngHeader(1)}),/dimensions/);
 await assert.rejects(compileIconKit([],false,{rasterize:async()=>pngHeader(16)}));
});

test('optional micro artwork is routed only to small PNG and ICO entries',async()=>{
 const micro=[{id:1,kind:'circle',x:50,y:50,size:80,color:'#abcdef'}],calls=[];
 const kit=await compileIconKit(INITIAL,false,{micro,rasterize:async(svg,n)=>{calls.push([n,svg]);return pngHeader(n);}});
 const files=entries(kit),m=JSON.parse(dec.decode(files.get('manifest.json')));
 assert.equal(files.size,15);assert.equal(m.version,2);
 assert.deepEqual(m.variants.microPngSizes,[16,24,32]);assert.deepEqual(m.variants.microIcoSizes,[16,32]);
 for(const [n,svg] of calls)assert.equal(svg,dec.decode(files.get(n<=32?'identity-micro.svg':'identity.svg')));
 for(const f of m.files)assert.equal(createHash('sha256').update(files.get(f.name)).digest('hex'),f.sha256);
 await assert.rejects(compileIconKit(INITIAL,false,{micro:[],rasterize:async(s,n)=>pngHeader(n)}));
});
