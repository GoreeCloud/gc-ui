import {serializeSvg,selectionBounds} from './foundry-model.mjs';
import {checkPng,encodeZip,sha256} from './icon-compiler.mjs';
export const DENSITIES=Object.freeze([['mdpi',1],['hdpi',1.5],['xhdpi',2],['xxhdpi',3],['xxxhdpi',4]]);
const enc=new TextEncoder();
const xmlns='http://schemas.android.com/apk/res/android';
export function androidArtwork(shapes,{background='#18233d',mono=false}={}){
 if(typeof background!=='string'||!/^#[0-9a-f]{6}$/i.test(background))throw Error('Choose a solid Android background');
 const b=selectionBounds(shapes,shapes.map(s=>s.id));
 const span=Math.max(b.right-b.left,b.bottom-b.top);
 const cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
 const render=(size,target,isMono,opaque)=>{
  const body=serializeSvg(shapes,isMono).split('\n').slice(1,-2).join('\n');
  const scale=target/span;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'">\n'+
   (opaque?'<rect width="'+size+'" height="'+size+'" fill="'+background+'"/>\n':'')+
   '<g transform="translate('+size/2+' '+size/2+') scale('+scale+') translate('+(-cx)+' '+(-cy)+')">\n'+body+'\n</g>\n</svg>\n';
 };
 return {foreground:render(108,60,mono,false),monochrome:render(108,60,true,false),legacy:render(48,36,mono,true)};
}
export async function compileAndroidKit(shapes,{background='#18233d',mono=false,rasterize,progress=()=>{}}){
 const artwork=androidArtwork(shapes,{background,mono}),files=[];
 const add=(name,contents)=>files.push({name,bytes:enc.encode(contents)});
 const adaptive=themed=>'<adaptive-icon xmlns:android="'+xmlns+'">\n  <background android:drawable="@color/gc_candidate_background"/>\n  <foreground android:drawable="@drawable/gc_candidate_foreground"/>\n'+(themed?'  <monochrome android:drawable="@drawable/gc_candidate_monochrome"/>\n':'')+'</adaptive-icon>\n';
 add('res/values/gc_candidate_colors.xml','<resources>\n  <color name="gc_candidate_background">'+background.toLowerCase()+'</color>\n</resources>\n');
 add('res/mipmap-anydpi-v26/gc_candidate_launcher.xml',adaptive(false));
 add('res/mipmap-anydpi-v33/gc_candidate_launcher.xml',adaptive(true));
 for(const [density,factor] of DENSITIES){
  for(const [role,dp,folder,name] of [['foreground',108,'drawable','gc_candidate_foreground'],['monochrome',108,'drawable','gc_candidate_monochrome'],['legacy',48,'mipmap','gc_candidate_launcher']]){
   const size=dp*factor,bytes=await rasterize(artwork[role],size);checkPng(bytes,size);
   files.push({name:'res/'+folder+'-'+density+'/'+name+'.png',bytes});
  }
  progress(density);
 }
 add('README.txt','DRAFT: review before installing. Merge res/ into a test app, compileSdk 33 or newer. Set android:icon="@mipmap/gc_candidate_launcher" in the application manifest. No roundIcon override included. Foreground fits a centered 60dp bounding square within the 108dp layer; visual mask review remains mandatory. Legacy fallback uses a solid square. Do not replace approved icons automatically.\n');
 const manifest={format:'goreecloud-android-icon-kit',version:1,disposition:'draft-not-approved',background:background.toLowerCase(),monochromeArtwork:!!mono,layerDp:108,fitDp:60,legacyDp:48,densities:DENSITIES.map(([name])=>name),files:[]};
 for(const {name,bytes} of files)manifest.files.push({name,bytes:bytes.length,sha256:await sha256(bytes)});
 add('manifest.json',JSON.stringify(manifest,null,2)+'\n');
 return encodeZip(files);
}
