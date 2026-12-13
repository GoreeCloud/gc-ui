import {serializeSvg} from './foundry-model.mjs';
export const ICON_SIZES=Object.freeze([16,24,32,48,64,128,180,192,256,512,1024]);
export const MICRO_SIZES=Object.freeze([16,24,32]);
export const ICO_SIZES=Object.freeze([16,32,48,64,128,256]);
const encoder=new TextEncoder();
const pngSignature=[137,80,78,71,13,10,26,10];
export function checkPng(bytes,size){
 if(!(bytes instanceof Uint8Array)||bytes.length<33||!pngSignature.every((b,i)=>bytes[i]===b))throw Error('Invalid PNG payload');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(v.getUint32(8)!==13||v.getUint32(12)!==0x49484452||v.getUint32(16)!==size||v.getUint32(20)!==size)throw Error('PNG dimensions do not match');
}
export function encodeIco(images){
 if(!Array.isArray(images)||!images.length||images.length>16)throw Error('Invalid ICO entries');
 const seen=new Set();
 let offset=6+16*images.length;
 for(const {size,bytes} of images){
  if(!Number.isInteger(size)||size<1||size>256||seen.has(size))throw Error('Invalid ICO size');
  seen.add(size);checkPng(bytes,size);offset+=bytes.length;
 }
 const out=new Uint8Array(offset),v=new DataView(out.buffer);
 v.setUint16(2,1,true);v.setUint16(4,images.length,true);
 offset=6+16*images.length;
 images.forEach(({size,bytes},i)=>{
  const p=6+16*i;
  out[p]=out[p+1]=size===256?0:size;
  v.setUint16(p+4,1,true);v.setUint16(p+6,32,true);
  v.setUint32(p+8,bytes.length,true);v.setUint32(p+12,offset,true);
  out.set(bytes,offset);offset+=bytes.length;
 });
 return out;
}
export function crc32(bytes){
 let c=0xffffffff;
 for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
 return (c^0xffffffff)>>>0;
}
// Small, bounded, uncompressed ZIP32 writer. Fixed DOS timestamp and UTF-8 names.
export function encodeZip(files){
 if(!Array.isArray(files)||!files.length||files.length>64)throw Error('Invalid archive entries');
 const seen=new Set();
 const entries=files.map(({name,bytes})=>{
  if(typeof name!=='string'||!/^([a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*$/i.test(name)||seen.has(name)||!(bytes instanceof Uint8Array))throw Error('Invalid archive entry');
  seen.add(name);return {name:encoder.encode(name),bytes,crc:crc32(bytes)};
 });
 const local=entries.reduce((n,e)=>n+30+e.name.length+e.bytes.length,0);
 const central=entries.reduce((n,e)=>n+46+e.name.length,0);
 if(local+central+22>32*1024*1024)throw Error('Archive exceeds 32 MiB');
 const out=new Uint8Array(local+central+22),v=new DataView(out.buffer);
 const u16=(p,n)=>v.setUint16(p,n,true),u32=(p,n)=>v.setUint32(p,n,true);
 let p=0,q=local;
 for(const e of entries){
  const n=e.name.length,z=e.bytes.length;
  u32(p,0x04034b50);u16(p+4,20);u16(p+6,0x800);u16(p+12,33);
  u32(p+14,e.crc);u32(p+18,z);u32(p+22,z);u16(p+26,n);
  out.set(e.name,p+30);out.set(e.bytes,p+30+n);
  u32(q,0x02014b50);u16(q+4,20);u16(q+6,20);u16(q+8,0x800);u16(q+14,33);
  u32(q+16,e.crc);u32(q+20,z);u32(q+24,z);u16(q+28,n);u32(q+42,p);
  out.set(e.name,q+46);
  p+=30+n+z;q+=46+n;
 }
 u32(q,0x06054b50);u16(q+8,entries.length);u16(q+10,entries.length);u32(q+12,central);u32(q+16,local);
 return out;
}
export async function sha256(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function compileIconKit(shapes,mono,{rasterize,progress=()=>{},micro=null}){
 const svg=serializeSvg(shapes,mono);
 const microSvg=micro===null?null:serializeSvg(micro,mono);
 const master=encoder.encode(svg),files=[{name:'identity.svg',bytes:master}];
 if(microSvg)files.push({name:"identity-micro.svg",bytes:encoder.encode(microSvg)});
 const images=[];
 for(const size of ICON_SIZES){
  const bytes=await rasterize(microSvg&&MICRO_SIZES.includes(size)?microSvg:svg,size);checkPng(bytes,size);
  images.push({size,bytes});files.push({name:'png/icon-'+size+'.png',bytes});
  progress(size);
 }
 files.push({name:'favicon.ico',bytes:encodeIco(images.filter(i=>ICO_SIZES.includes(i.size)))});
 const manifest={format:'goreecloud-identity-kit',version:microSvg?2:1,disposition:'draft-not-approved',artboard:100,monochrome:!!mono,pngSizes:ICON_SIZES,icoSizes:ICO_SIZES,...(microSvg?{variants:{master:'identity.svg',micro:'identity-micro.svg',microPngSizes:MICRO_SIZES,microIcoSizes:ICO_SIZES.filter(n=>MICRO_SIZES.includes(n))}}:{}),files:[]};
 for(const {name,bytes} of files)manifest.files.push({name,bytes:bytes.length,sha256:await sha256(bytes)});
 files.push({name:'manifest.json',bytes:encoder.encode(JSON.stringify(manifest,null,2)+'\n')});
 return encodeZip(files);
}
export async function rasterizeSvg(svg,size){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
  ctx.drawImage(img,0,0,size,size);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG encoding failed');
  return new Uint8Array(await blob.arrayBuffer());
 }finally{URL.revokeObjectURL(url);}
}
