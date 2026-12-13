import {serializeSvg,selectionBounds} from './foundry-model.mjs';
import {checkPng,encodeIco,encodeZip,sha256} from './icon-compiler.mjs';
const enc=new TextEncoder();
export const WINDOWS_ICO=Object.freeze([16,24,32,48,64,128,256]);
export const TARGET_SIZES=Object.freeze([16,24,32,48,256]);
export const WINDOWS_SCALES=Object.freeze([100,200,400]);
const roles=[['Square44x44Logo',44],['Square150x150Logo',150],['StoreLogo',50]];
export function windowsArtwork(shapes,{mono=false}={}){
 const b=selectionBounds(shapes,shapes.map(s=>s.id)),span=Math.max(b.right-b.left,b.bottom-b.top);
 const body=serializeSvg(shapes,mono).split('\n').slice(1,-2).join('\n');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n<g transform="translate(50 50) scale('+(80/span)+') translate('+(-(b.left+b.right)/2)+' '+(-(b.top+b.bottom)/2)+')">\n'+body+'\n</g>\n</svg>\n';
}
export async function compileWindowsKit(shapes,{mono=false,rasterize,progress=()=>{}}){
 const svg=windowsArtwork(shapes,{mono}),files=[],cache=new Map();
 const add=(name,contents)=>files.push({name,bytes:enc.encode(contents)});
 async function png(n){
  if(!cache.has(n)){const b=await rasterize(svg,n);checkPng(b,n);cache.set(n,b);progress(n);}
  return cache.get(n);
 }
 const entries=[];
 for(const size of WINDOWS_ICO)entries.push({size,bytes:await png(size)});
 files.push({name:'desktop/application.ico',bytes:encodeIco(entries)});
 for(const [role,base] of roles)for(const scale of WINDOWS_SCALES){
  const size=base*scale/100;
  files.push({name:'Assets/'+role+(scale===100?'':'.scale-'+scale)+'.png',bytes:await png(size)});
 }
 for(const size of TARGET_SIZES)files.push({name:'Assets/Square44x44Logo.targetsize-'+size+'.png',bytes:await png(size)});
 add('README.txt','DRAFT ASSETS ONLY. For desktop builds, select desktop/application.ico as the executable or window icon in the appropriate build tooling. For a packaged Windows app, copy Assets into a disposable project and refer to Assets\\Square44x44Logo.png, Assets\\Square150x150Logo.png and Assets\\StoreLogo.png in its existing package manifest. This kit does not create or replace package identity, signing configuration or a complete MSIX manifest. Transparent artwork uses a conservative 80% fit; verify legibility, theme contrast, target-size resource selection and actual Windows rendering. No unplated or contrast-qualified alternates are provided.\n');
 const manifest={format:'goreecloud-windows-icon-kit',version:1,disposition:'draft-not-approved',fitPercent:80,monochromeArtwork:!!mono,icoSizes:WINDOWS_ICO,targetSizes:TARGET_SIZES,scales:WINDOWS_SCALES,files:[]};
 for(const f of files)manifest.files.push({name:f.name,bytes:f.bytes.length,sha256:await sha256(f.bytes)});
 add('manifest.json',JSON.stringify(manifest,null,2)+'\n');
 return encodeZip(files);
}
