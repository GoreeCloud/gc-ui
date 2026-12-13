import {serializeSvg} from './foundry-model.mjs';
import {androidArtwork} from './android-icon-compiler.mjs';
import {appleArtwork} from './apple-icon-compiler.mjs';
import {windowsArtwork} from './windows-icon-compiler.mjs';
import {inspectArtwork} from './identity-optics.mjs';
export const PREVIEW_PROFILES={
 general:{label:'Master / web',masks:['square']},
 android:{label:'Android',masks:['circle','rounded','squircle']},
 apple:{label:'Apple',masks:['rounded','square']},
 windows:{label:'Windows',masks:['square']}
};
const contours={
 square:'<rect width="100" height="100"/>',
 circle:'<circle cx="50" cy="50" r="50"/>',
 rounded:'<rect width="100" height="100" rx="23"/>',
 squircle:'<path d="M50 0 C92 0 100 8 100 50 S92 100 50 100 S0 92 0 50 S8 0 50 0Z"/>'
};
const wrap=body=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n'+body+'\n</svg>';
export function buildPreview(shapes,{profile='general',mask='square',background='#ffffff',mono=false}={}){
 if(!Object.hasOwn(PREVIEW_PROFILES,profile)||!PREVIEW_PROFILES[profile].masks.includes(mask)||typeof background!=='string'||!/^#[0-9a-f]{6}$/i.test(background))throw Error('Invalid preview configuration');
 let svg,view='0 0 100 100';
 if(profile==='android'){svg=androidArtwork(shapes,{background,mono}).foreground;view='18 18 72 72';}
 else if(profile==='apple')svg=appleArtwork(shapes,{background,mono,transparent:true});
 else if(profile==='windows')svg=windowsArtwork(shapes,{mono});
 else svg=serializeSvg(shapes,mono);
 const content=svg.trimEnd().split('\n').slice(1,-1).join('\n');
 const nested='<svg width="100" height="100" viewBox="'+view+'" overflow="hidden">'+content+'</svg>';
 const clip='<defs><clipPath id="preview-clip">'+contours[mask]+'</clipPath></defs>';
 const unmasked=wrap(nested);
 const masked=wrap(clip+'<g clip-path="url(#preview-clip)">'+nested+'</g>');
 const composite=wrap(clip+'<g clip-path="url(#preview-clip)"><rect width="100" height="100" fill="'+background+'"/>'+nested+'</g>');
 return {unmasked,masked,composite};
}
export async function inspectPreview(preview,background){
 const [before,after]=await Promise.all([inspectArtwork(preview.unmasked,background),inspectArtwork(preview.masked,background)]);
 return after.map((row,i)=>({...row,maskLoss:before[i].coverage?Math.max(0,100*(before[i].coverage-row.coverage)/before[i].coverage):null}));
}
