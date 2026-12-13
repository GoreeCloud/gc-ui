import outlines from './wordmark/outlines.json' with {type:'json'};
import {serializeSvg,selectionBounds} from './foundry-model.mjs';
export const WORDMARK_DEFAULT={text:'GoreeCloud',weight:'bold',tracking:0,color:'#18233d',layout:'wordmark'};
const round=n=>Math.round(n*1e5)/1e5;
export function validateWordmark(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.keys(value).every(k=>Object.hasOwn(WORDMARK_DEFAULT,k)||k==='pairSpacing')||
 !Object.keys(WORDMARK_DEFAULT).every(k=>Object.hasOwn(value,k))||
 typeof value.text!=='string'||!/^[A-Za-z0-9 &.\-]{1,40}$/.test(value.text)||!/[A-Za-z0-9]/.test(value.text)||
 !['regular','bold'].includes(value.weight)||!Number.isInteger(value.tracking)||value.tracking< -20||value.tracking>100||
 typeof value.color!=='string'||!/^#[0-9a-f]{6}$/i.test(value.color)||!['wordmark','horizontal','stacked'].includes(value.layout))throw Error('Use 1–40 supported Latin letters, digits, spaces, ampersand, period or hyphen, with valid lettering settings.');
 const text=value.text.trim(),spacing=value.pairSpacing;
 if(spacing!==undefined&&(!Array.isArray(spacing)||spacing.length!==text.length-1||!spacing.every(n=>Number.isInteger(n)&&n>=-100&&n<=150)))throw Error('Invalid individual letter spacing');
 const {pairSpacing:ignored,...base}=value;
 return {...base,text,color:value.color.toLowerCase(),...(spacing?.some(n=>n!==0)?{pairSpacing:[...spacing]}:{})};
}
export function wordmarkGeometry(input){
 const value=validateWordmark(input),font=outlines[value.weight],factor=100/font.units;
 let cursor=0,index=0,previous='',minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const paths=[];
 for(const ch of value.text){
  const g=font.glyphs[ch];
  if(previous)cursor+=(font.kern[previous+ch]??0)*factor+(value.tracking+(value.pairSpacing?.[index-1]??0))/10;
  if(g.bounds){
   const [x0,y0,x1,y1]=g.bounds;
   minX=Math.min(minX,cursor+x0*factor);maxX=Math.max(maxX,cursor+x1*factor);
   minY=Math.min(minY,-y1*factor);maxY=Math.max(maxY,-y0*factor);
   paths.push({d:g.d,x:round(cursor)});
  }
  cursor+=g.advance*factor;previous=ch;index++;
 }
 return {paths,factor,width:maxX-minX,height:maxY-minY,minX,minY};
}
export function wordmarkSvg(input,shapes=[]){
 const value=validateWordmark(input),g=wordmarkGeometry(value);
 // Use a 100-unit symbol box, 25-unit gap and 25-unit clear space.
 const horizontal=value.layout==='horizontal',stacked=value.layout==='stacked';
 let symbol='',textX=0,textY=0,w=g.width,h=g.height,pad=12;
 if(horizontal||stacked){
  const b=selectionBounds(shapes,shapes.map(s=>s.id)),s=100/Math.max(b.right-b.left,b.bottom-b.top);
  const body=serializeSvg(shapes).trimEnd().split('\n').slice(1,-1).join('\n');
  symbol='<g transform="translate(50 50) scale('+round(s)+') translate('+round(-(b.left+b.right)/2)+' '+round(-(b.top+b.bottom)/2)+')">'+body+'</g>';
  if(horizontal){textX=125;textY=(100-g.height)/2;w=125+g.width;h=Math.max(100,g.height);}
  else{w=Math.max(100,g.width);h=125+g.height;textX=(w-g.width)/2;textY=125;symbol='<g transform="translate('+round((w-100)/2)+' 0)">'+symbol+'</g>';}
  pad=25;
 }
 const body=g.paths.map(p=>'<path d="'+p.d+'" transform="translate('+p.x+' 0) scale('+g.factor+' '+(-g.factor)+')"/>').join('\n');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+round(w+2*pad)+' '+round(h+2*pad)+'">\n<g transform="translate('+pad+' '+pad+')">'+symbol+'<g fill="'+value.color+'" transform="translate('+round(textX-g.minX)+' '+round(textY-g.minY)+')">'+body+'</g></g>\n</svg>\n';
}
export function serializeWordmark(value){
 const lettering=validateWordmark(value);
 return JSON.stringify({format:'goreecloud-wordmark-project',version:lettering.pairSpacing||lettering.layout==='stacked'?2:1,lettering},null,2)+'\n';
}
export function parseWordmark(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>16384)throw Error('Wordmark file exceeds 16 KiB');
 let d;try{d=JSON.parse(text);}catch{throw Error('Invalid wordmark JSON');}
 if(!d||Object.keys(d).length!==3||d.format!=='goreecloud-wordmark-project'||![1,2].includes(d.version))throw Error('Unsupported wordmark format');
 if(d.version===1&&(d.lettering?.pairSpacing!==undefined||d.lettering?.layout==='stacked'))throw Error('Lettering requires project format version 2');
 return validateWordmark(d.lettering);
}
