export const KINDS=['rect','circle','diamond','ring'];
export const LIMIT=24;
export const COLORS=['#3559d5','#008779','#cd6345','#9b51be','#18233d','#ffffff'];
export const INITIAL=[
 {id:1,kind:'diamond',x:50,y:34,size:48,color:'#3559d5'},
 {id:2,kind:'ring',x:50,y:65,size:38,color:'#008779'}
];
export function validate(shapes){
 if(!Array.isArray(shapes)||shapes.length>LIMIT)throw Error('Invalid layer count');
 const ids=new Set();
 for(const s of shapes){
  if(!s||!Number.isSafeInteger(s.id)||s.id<1||ids.has(s.id)||!KINDS.includes(s.kind)||!/^#[0-9a-f]{6}$/i.test(s.color)||!Number.isInteger(s.size)||s.size<8||s.size>100||!Number.isFinite(s.x)||!Number.isFinite(s.y)||s.x<s.size/2||s.x>100-s.size/2||s.y<s.size/2||s.y>100-s.size/2)throw Error('Invalid geometry or solid paint');
  ids.add(s.id);
 }
 return shapes;
}
export function normalize(s){
 const size=Math.max(8,Math.min(100,Math.round(Number(s.size))));
 const clamp=n=>Math.max(size/2,Math.min(100-size/2,Math.round(Number(n)*2)/2));
 const result={...s,size,x:clamp(s.x),y:clamp(s.y)};
 validate([result]);return result;
}
export function geometry(s){
 validate([s]);
 const {x,y,size,kind}=s,r=size/2;
 if(kind==='circle')return {tag:'circle',attrs:{cx:x,cy:y,r}};
 if(kind==='rect')return {tag:'rect',attrs:{x:x-r,y:y-r,width:size,height:size,rx:size/6}};
 if(kind==='diamond')return {tag:'path',attrs:{d:`M${x} ${y-r} L${x+r} ${y} L${x} ${y+r} L${x-r} ${y} Z`}};
 const inner=r*.48;
 return {tag:'path',attrs:{d:`M${x-r} ${y} a${r} ${r} 0 1 0 ${size} 0 a${r} ${r} 0 1 0 -${size} 0 Z M${x-inner} ${y} a${inner} ${inner} 0 1 0 ${inner*2} 0 a${inner} ${inner} 0 1 0 -${inner*2} 0 Z`,'fill-rule':'evenodd'}};
}
export function serializeSvg(shapes,mono=false){
 validate(shapes);
 if(!shapes.length)throw Error('Add at least one layer before export');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n'+shapes.map(s=>{
  const {tag,attrs}=geometry(s);
  return '  <'+tag+' '+Object.entries({...attrs,fill:mono?'#000000':s.color.toLowerCase()}).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>';
 }).join('\n')+'\n</svg>\n';
}
export function moveLayer(shapes,id,delta){
 const i=shapes.findIndex(s=>s.id===id),j=i+delta;
 if(i<0||j<0||j>=shapes.length||Math.abs(delta)!==1)return shapes;
 const next=[...shapes];[next[i],next[j]]=[next[j],next[i]];return next;
}
