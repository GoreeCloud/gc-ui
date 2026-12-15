import {validate,selectionBounds,extent} from './foundry-model.mjs';
const round=n=>Math.round(n*1e6)/1e6;
export function fitArtwork(shapes,target){
 if(![64,76,88].includes(target))throw Error('Unsupported fit target');
 const b=selectionBounds(shapes,shapes.map(s=>s.id));
 const scale=target/Math.max(b.right-b.left,b.bottom-b.top),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
 const next=shapes.map(s=>({...s,x:round(50+(s.x-cx)*scale),y:round(50+(s.y-cy)*scale),size:Math.floor(s.size*scale)}));
 // Round down whole-unit sizes to keep the target envelope conservative.
 try{return validate(next);}catch{throw Error('Fit cannot preserve all layers within supported size limits. Adjust the source artwork first.');}
}
export function centerByMass(shapes,center){
 const b=selectionBounds(shapes,shapes.map(s=>s.id));
 if(!center||![center.x,center.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw Error('No measurable artwork center');
 const dx=Math.max(-b.left,Math.min(100-b.right,50-center.x));
 const dy=Math.max(-b.top,Math.min(100-b.bottom,50-center.y));
 const next=shapes.map(s=>{const e=extent(s);return {...s,x:Math.max(e,Math.min(100-e,s.x+dx)),y:Math.max(e,Math.min(100-e,s.y+dy))};});
 return {shapes:validate(next),limited:Math.abs(dx-(50-center.x))>1e-6||Math.abs(dy-(50-center.y))>1e-6};
}
