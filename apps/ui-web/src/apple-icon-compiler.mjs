import {serializeSvg,selectionBounds} from './foundry-model.mjs';
import {checkPng,encodeZip,sha256} from './icon-compiler.mjs';
const enc=new TextEncoder();
export const MAC_POINTS=Object.freeze([16,32,128,256,512]);
export function appleArtwork(shapes,{background='#18233d',mono=false,transparent=false}={}){
 if(typeof background!=='string'||!/^#[0-9a-f]{6}$/i.test(background))throw Error('Choose a solid Apple icon background');
 const b=selectionBounds(shapes,shapes.map(s=>s.id)),span=Math.max(b.right-b.left,b.bottom-b.top);
 const body=serializeSvg(shapes,mono).split('\n').slice(1,-2).join('\n');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n'+(transparent?'':'<rect width="100" height="100" fill="'+background+'"/>\n')+'<g transform="translate(50 50) scale('+(72/span)+') translate('+(-(b.left+b.right)/2)+' '+(-(b.top+b.bottom)/2)+')">\n'+body+'\n</g>\n</svg>\n';
}
export async function rasterizeOpaque(svg,size){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');
  ctx.drawImage(img,0,0,size,size);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG encoding failed');
  return new Uint8Array(await blob.arrayBuffer());
 }finally{URL.revokeObjectURL(url);}
}
export async function compileAppleKit(shapes,{background='#18233d',mono=false,rasterize,progress=()=>{}}){
 const svg=appleArtwork(shapes,{background,mono}),files=[],cache=new Map();
 const add=(name,contents)=>files.push({name,bytes:enc.encode(contents)});
 const info={author:'xcode',version:1};
 const json=value=>JSON.stringify(value,null,2)+'\n';
 const root='Assets.xcassets/',ios=root+'GCandidateIOS.appiconset/',mac=root+'GCandidateMac.appiconset/';
 async function png(n){
  if(!cache.has(n)){
   const bytes=await rasterize(svg,n);checkPng(bytes,n);
   if(bytes[25]!==2||bytes[24]!==8)throw Error('Apple profile requires 8-bit RGB PNG without alpha channel');
   cache.set(n,bytes);progress(n);
  }
  return cache.get(n);
 }
 add(root+'Contents.json',json({info}));
 files.push({name:ios+'icon-1024.png',bytes:await png(1024)});
 add(ios+'Contents.json',json({images:[{filename:'icon-1024.png',idiom:'universal',platform:'ios',size:'1024x1024'}],info}));
 const images=[];
 for(const points of MAC_POINTS)for(const scale of [1,2]){
  const filename='icon-'+points+'-'+scale+'x.png';
  files.push({name:mac+filename,bytes:await png(points*scale)});
  images.push({filename,idiom:'mac',scale:scale+'x',size:points+'x'+points});
 }
 add(mac+'Contents.json',json({images,info}));
 add('README.txt','DRAFT: import the relevant appiconset into a disposable Xcode target; select GCandidateIOS or GCandidateMac as its app icon source. Default flat bitmap profile only. No baked-in corner mask, dark/tinted variants, Icon Composer layers or App Store acceptance. Review on target hardware before replacing any approved icon.\n');
 const manifest={format:'goreecloud-apple-icon-kit',version:1,disposition:'draft-not-approved',background:background.toLowerCase(),fitPercent:72,monochromeArtwork:!!mono,profile:'flat-bitmap-asset-catalog',files:[]};
 for(const {name,bytes} of files)manifest.files.push({name,bytes:bytes.length,sha256:await sha256(bytes)});
 add('manifest.json',json(manifest));
 return encodeZip(files);
}
