export const KINDS=['rect','circle','diamond','ring','triangle','hexagon','curve'];
export const LIMIT=24;
export const PROJECT_BYTES=65536;
export const COLORS=['#3559d5','#008779','#cd6345','#9b51be','#18233d','#ffffff'];
export const INITIAL=[
 {id:1,kind:'diamond',x:50,y:34,size:48,color:'#3559d5'},
 {id:2,kind:'ring',x:50,y:65,size:38,color:'#008779'}
];
const round=n=>Math.round(n*1e6)/1e6;
const fields=['id','kind','x','y','size','color','angle','detail'];
export const DETAILS={
 rect:{label:'Corner radius (% of half-size)',min:0,max:100,initial:33},
 ring:{label:'Opening (% of outer radius)',min:10,max:90,initial:48},
 curve:{label:'Curve tension',min:0,max:100,initial:55}
};
export function shapeDetail(s){return Object.hasOwn(DETAILS,s.kind)?DETAILS[s.kind]:null;}
export function extent(s){
 const r=s.size/2,a=(s.angle??0)*Math.PI/180;
 if(s.kind==='rect'||s.kind==='curve')return round(r*(Math.abs(Math.cos(a))+Math.abs(Math.sin(a))));
 if(s.kind==='diamond')return round(r*Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))));
 return r; // all other primitives lie inside the circumscribed circle
}
export function validate(shapes){
 if(!Array.isArray(shapes)||shapes.length>LIMIT)throw Error('Invalid layer count');
 const ids=new Set();
 for(const s of shapes){
  if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).some(k=>!fields.includes(k))||!Number.isSafeInteger(s.id)||s.id<1||s.id>1e9||ids.has(s.id)||!KINDS.includes(s.kind)||typeof s.color!=='string'||!/^#[0-9a-f]{6}$/i.test(s.color)||!Number.isInteger(s.size)||s.size<8||s.size>100||!Number.isFinite(s.x)||!Number.isFinite(s.y)||(s.angle!==undefined&&(!Number.isInteger(s.angle)||s.angle<0||s.angle>359)))throw Error('Invalid geometry or solid paint');
  const detail=shapeDetail(s);
  if(s.detail!==undefined&&(!detail||!Number.isInteger(s.detail)||s.detail<detail.min||s.detail>detail.max))throw Error('Invalid shape detail');
  const e=extent(s);
  if(e>50||s.x<e||s.x>100-e||s.y<e||s.y>100-e)throw Error('Layer exceeds the artboard');
  ids.add(s.id);
 }
 return shapes;
}
export function normalize(s){
 const angle=((Math.round(Number(s.angle??0))%360)+360)%360;
 const unit=extent({...s,angle,size:2});
 const size=Math.max(8,Math.min(100,Math.floor(100/unit),Math.round(Number(s.size))));
 const e=extent({...s,angle,size});
 const clamp=n=>Math.max(e,Math.min(100-e,Math.round(Number(n)*2)/2));
 const result={...s,size,x:clamp(s.x),y:clamp(s.y)};
 if(s.angle!==undefined)result.angle=angle;
 validate([result]);return result;
}
export function geometry(s){
 validate([s]);
 const {x,y,size,kind}=s,r=size/2;
 const transform=s.angle?{transform:`rotate(${s.angle} ${x} ${y})`}:{};
 if(kind==='circle')return {tag:'circle',attrs:{cx:x,cy:y,r,...transform}};
 if(kind==='rect')return {tag:'rect',attrs:{x:x-r,y:y-r,width:size,height:size,rx:s.detail===undefined?size/6:r*s.detail/100,...transform}};
 if(kind==='diamond')return {tag:'path',attrs:{d:`M${x} ${y-r} L${x+r} ${y} L${x} ${y+r} L${x-r} ${y} Z`,...transform}};
 if(kind==='triangle'||kind==='hexagon'){
  const count=kind==='triangle'?3:6;
  const points=Array.from({length:count},(_,i)=>{const a=i*2*Math.PI/count-Math.PI/2;return round(x+r*Math.cos(a))+','+round(y+r*Math.sin(a));}).join(' ');
  return {tag:'polygon',attrs:{points,...transform}};
 }
 if(kind==='curve'){
  // Cardinal anchors with symmetric tangents: 0 = straight diamond edges,
  // ~55 = circle-like; 100 = fuller rounded contour. Every control point
  // stays inside the local square; its rotated enclosing square is safe.
  const h=r*(s.detail??55)/100;
  const pts=[['M',x,y-r],['C',x+h,y-r,x+r,y-h,x+r,y],
   ['C',x+r,y+h,x+h,y+r,x,y+r],['C',x-h,y+r,x-r,y+h,x-r,y],
   ['C',x-r,y-h,x-h,y-r,x,y-r],['Z']];
  return {tag:'path',attrs:{d:pts.map(([cmd,...nums])=>[cmd,...nums.map(round)].join(' ')).join(' '),...transform}};
 }
 const inner=s.detail===undefined?r*.48:r*s.detail/100;
 return {tag:'path',attrs:{d:`M${x-r} ${y} a${r} ${r} 0 1 0 ${size} 0 a${r} ${r} 0 1 0 -${size} 0 Z M${x-inner} ${y} a${inner} ${inner} 0 1 0 ${inner*2} 0 a${inner} ${inner} 0 1 0 -${inner*2} 0 Z`,'fill-rule':'evenodd',...transform}};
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
function canonical(shapes){
 return validate(shapes).map(s=>({id:s.id,kind:s.kind,x:s.x,y:s.y,size:s.size,color:s.color.toLowerCase(),angle:s.angle??0,...(s.detail!==undefined?{detail:s.detail}:{})}));
}
export function serializeProject(shapes){
 const layers=canonical(shapes);
 const version=layers.some(s=>s.kind==='curve'||s.detail!==undefined)?2:1;
 return JSON.stringify({format:'goreecloud-identity-project',version,artboard:100,layers},null,2)+'\n';
}
export function parseProject(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>PROJECT_BYTES)throw Error('Project exceeds 64 KiB');
 let data;try{data=JSON.parse(text);}catch{throw Error('Invalid project JSON');}
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==4||data.format!=='goreecloud-identity-project'||![1,2].includes(data.version)||data.artboard!==100||!Array.isArray(data.layers))throw Error('Unsupported project format or version');
 const layers=canonical(data.layers);
 if(data.version===1&&layers.some(s=>s.kind==='curve'||s.detail!==undefined))throw Error('Shape requires project format version 2');
 return layers;
}

// Return a translation only; preserve size, rotation and paint.
export function placeLayer(shape,x,y,{snap=false,step=5}={}){
 validate([shape]);
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(step)||step<=0)throw Error('Invalid placement');
 const e=extent(shape);
 const coord=n=>Math.max(e,Math.min(100-e,Math.round(n/(snap?step:.5))*(snap?step:.5)));
 const next={...shape,x:coord(x),y:coord(y)};
 validate([next]);return next;
}
export function alignLayer(shape,axis,edge){
 validate([shape]);
 if(!['x','y'].includes(axis)||!['start','center','end'].includes(edge))throw Error('Invalid alignment');
 const e=extent(shape);
 const pos=edge==='center'?50:edge==='start'?e:100-e;
 const next={...shape,[axis]:pos};
 validate([next]);return next;
}
