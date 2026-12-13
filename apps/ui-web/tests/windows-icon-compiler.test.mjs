import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {windowsArtwork,compileWindowsKit,WINDOWS_ICO,TARGET_SIZES,WINDOWS_SCALES} from '../src/windows-icon-compiler.mjs';
import {INITIAL} from '../src/foundry-model.mjs';
function png(n){const a=new Uint8Array(33),v=new DataView(a.buffer);a.set([137,80,78,71,13,10,26,10]);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,n);v.setUint32(20,n);return a;}
function unpack(a){const v=new DataView(a.buffer),d=new TextDecoder(),m=new Map();let p=0;while(v.getUint32(p,true)===0x04034b50){const n=v.getUint16(p+26,true),z=v.getUint32(p+18,true),s=p+30+n;m.set(d.decode(a.slice(p+30,s)),a.slice(s,s+z));p=s+z;}return m;}
test('Windows artwork fits transparent bounds and preserves monochrome mode',()=>{
 assert.match(windowsArtwork(INITIAL),/translate\(50 50\) scale\(/);
 assert.match(windowsArtwork(INITIAL,{mono:true}),/fill="#000000"/);
 assert.throws(()=>windowsArtwork([]));
});
test('Windows kit has desktop ICO, scale and target-size variants with hashes',async()=>{
 const progress=[],files=unpack(await compileWindowsKit(INITIAL,{rasterize:async(s,n)=>png(n),progress:n=>progress.push(n)}));
 assert.equal(files.size,17);
 const ico=files.get('desktop/application.ico'),v=new DataView(ico.buffer);
 assert.equal(v.getUint16(4,true),7);
 for(const [i,n] of WINDOWS_ICO.entries())assert.equal(ico[6+i*16],n===256?0:n);
 const dim=name=>new DataView(files.get(name).buffer).getUint32(16);
 for(const [role,n] of [['Square44x44Logo',44],['Square150x150Logo',150],['StoreLogo',50]])for(const scale of WINDOWS_SCALES)assert.equal(dim('Assets/'+role+(scale===100?'':'.scale-'+scale)+'.png'),n*scale/100);
 for(const n of TARGET_SIZES)assert.equal(dim('Assets/Square44x44Logo.targetsize-'+n+'.png'),n);
 const m=JSON.parse(new TextDecoder().decode(files.get('manifest.json')));
 assert.equal(m.files.length,16);assert.equal(m.disposition,'draft-not-approved');
 for(const f of m.files)assert.equal(createHash('sha256').update(files.get(f.name)).digest('hex'),f.sha256);
 assert.equal(new Set(progress).size,progress.length);
 await assert.rejects(compileWindowsKit(INITIAL,{rasterize:async()=>png(1)}),/dimensions/);
});
