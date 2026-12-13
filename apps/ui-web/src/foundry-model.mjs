export const KINDS=['rect','circle','diamond','ring','triangle','hexagon','curve'];
export const LIMIT=24;
export const PROJECT_BYTES=65536;
export const COLORS=['#3559d5','#008779','#cd6345','#9b51be','#18233d','#ffffff'];
export const INITIAL=[
 {id:1,kind:'diamond',x:50,y:34,size:48,color:'#3559d5'},
 {id:2,kind:'ring',x:50,y:65,size:38,color:'#008779'}
];
const round=n=>Math.round(n*1e6)/1e6;
const fields=['id','kind','x','y','size','color','angle','detail','cutout'];
export const DETAILS={
 rect:{label:'Corner radius (% of half-size)',min:0,max:100,initial:33},
 ring:{label:'Opening (% of outer radius)',min:10,max:90,initial:48},
 curve:{label:'Curve tension',min:0,max:100,initial:55}
};
export function shapeDetail(s){return Object.hasOwn(DETAILS,s.kind)?DETAILS[s.kind]:null;}
// Conservative inscribed disk as a fraction of the host half-size.
export function apertureLimit(s){
 return ({rect:1,circle:1,diamond:Math.SQRT1_2,triangle:.5,hexagon:Math.sqrt(3)/2,curve:Math.SQRT1_2})[s.kind]??0;
}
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
  if(s.cutout!==undefined){
   const c=s.cutout;
   if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==3||!Object.keys(c).every(k=>['x','y','radius'].includes(k))||![c.x,c.y,c.radius].every(Number.isFinite)||c.radius<.05||Math.hypot(c.x,c.y)+c.radius>apertureLimit(s)-.01)throw Error('Circular opening must be fully inside the supported host');
  }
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
function baseGeometry(s){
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
function circlePath(x,y,r){
 return `M${x-r} ${y} a${r} ${r} 0 1 0 ${2*r} 0 a${r} ${r} 0 1 0 -${2*r} 0 Z`;
}
export function geometry(s){
 const base=baseGeometry(s);
 if(!s.cutout)return base;
 const {tag,attrs}=base;
 let outer;
 if(tag==='path')outer=attrs.d;
 else if(tag==='circle')outer=circlePath(attrs.cx,attrs.cy,attrs.r);
 else if(tag==='polygon')outer='M '+attrs.points.split(' ').join(' L ')+' Z';
 else {
  const {x,y,width:w,height:h,rx:r}=attrs;
  outer=r===0?`M${x} ${y} H${x+w} V${y+h} H${x} Z`:
   `M${x+r} ${y} H${x+w-r} A${r} ${r} 0 0 1 ${x+w} ${y+r} V${y+h-r} A${r} ${r} 0 0 1 ${x+w-r} ${y+h} H${x+r} A${r} ${r} 0 0 1 ${x} ${y+h-r} V${y+r} A${r} ${r} 0 0 1 ${x+r} ${y} Z`;
 }
 const r=s.size/2,c=s.cutout;
 return {tag:'path',attrs:{d:outer+' '+circlePath(s.x+c.x*r,s.y+c.y*r,c.radius*r),'fill-rule':'evenodd',...(attrs.transform?{transform:attrs.transform}:{})}};
}
// Only an adjacent, unmodified circular layer may be subtracted. Its center
// is transformed into the host's local frame; removing it preserves z-order.
export function subtractCircleAbove(shapes,hostId){
 validate(shapes);
 const index=shapes.findIndex(s=>s.id===hostId);
 const host=shapes[index],cutter=shapes[index+1];
 if(index<0||!host||host.cutout||!apertureLimit(host)||!cutter||cutter.kind!=='circle'||cutter.cutout)throw Error('Select a supported solid host directly below a solid circle');
 const a=-(host.angle??0)*Math.PI/180,dx=cutter.x-host.x,dy=cutter.y-host.y,r=host.size/2;
 const cutout={x:round((dx*Math.cos(a)-dy*Math.sin(a))/r),y:round((dx*Math.sin(a)+dy*Math.cos(a))/r),radius:round(cutter.size/host.size)};
 const result=shapes.map(s=>s.id===hostId?{...s,cutout}:s).filter(s=>s.id!==cutter.id);
 validate(result);return result;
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
 return validate(shapes).map(s=>({id:s.id,kind:s.kind,x:s.x,y:s.y,size:s.size,color:s.color.toLowerCase(),angle:s.angle??0,...(s.detail!==undefined?{detail:s.detail}:{}),...(s.cutout?{cutout:{x:s.cutout.x,y:s.cutout.y,radius:s.cutout.radius}}:{})}));
}
export function serializeProject(shapes){
 const layers=canonical(shapes);
 const version=layers.some(s=>s.cutout)?3:layers.some(s=>s.kind==='curve'||s.detail!==undefined)?2:1;
 return JSON.stringify({format:'goreecloud-identity-project',version,artboard:100,layers},null,2)+'\n';
}
export function parseProject(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>PROJECT_BYTES)throw Error('Project exceeds 64 KiB');
 let data;try{data=JSON.parse(text);}catch{throw Error('Invalid project JSON');}
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==4||data.format!=='goreecloud-identity-project'||![1,2,3].includes(data.version)||data.artboard!==100||!Array.isArray(data.layers))throw Error('Unsupported project format or version');
 const layers=canonical(data.layers);
 if(data.version<3&&layers.some(s=>s.cutout))throw Error('Opening requires project format version 3');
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

// Selection bounds are conservative, matching individual layer constraints.
export function selectionBounds(shapes,ids){
 validate(shapes);
 const chosen=shapes.filter(s=>ids.includes(s.id));
 if(!chosen.length)throw Error('Select at least one layer');
 return {left:Math.min(...chosen.map(s=>s.x-extent(s))),
 right:Math.max(...chosen.map(s=>s.x+extent(s))),
 top:Math.min(...chosen.map(s=>s.y-extent(s))),
 bottom:Math.max(...chosen.map(s=>s.y+extent(s)))};
}
export function translateSelection(shapes,ids,dx,dy,{snap=false,anchorId=ids[0]}={}){
 const b=selectionBounds(shapes,ids);
 if(!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('Invalid translation');
 const anchor=shapes.find(s=>s.id===anchorId&&ids.includes(s.id));
 if(!anchor)throw Error('Invalid selection anchor');
 const step=snap?5:.5;
 const x=Math.max(-b.left,Math.min(100-b.right,snap?Math.round((anchor.x+dx)/step)*step-anchor.x:Math.round(dx/step)*step));
 const y=Math.max(-b.top,Math.min(100-b.bottom,snap?Math.round((anchor.y+dy)/step)*step-anchor.y:Math.round(dy/step)*step));
 return shiftSelection(shapes,ids,x,y);
}
function shiftSelection(shapes,ids,dx,dy){
 // Clamp tiny floating-point overshoots only; all layers share one translation.
 const next=shapes.map(s=>{if(!ids.includes(s.id))return s;const e=extent(s);
 return {...s,x:Math.max(e,Math.min(100-e,s.x+dx)),y:Math.max(e,Math.min(100-e,s.y+dy))};});
 return validate(next);
}
export function alignSelection(shapes,ids,axis,edge){
 if(!['x','y'].includes(axis)||!['start','center','end'].includes(edge))throw Error('Invalid alignment');
 const b=selectionBounds(shapes,ids);
 const [lo,hi]=axis==='x'?[b.left,b.right]:[b.top,b.bottom];
 const shift=edge==='start'?-lo:edge==='end'?100-hi:50-(lo+hi)/2;
 return shiftSelection(shapes,ids,axis==='x'?shift:0,axis==='y'?shift:0);
}
export function distributeSelection(shapes,ids,axis){
 if(!['x','y'].includes(axis))throw Error('Invalid distribution axis');
 validate(shapes);
 const chosen=shapes.filter(s=>ids.includes(s.id)).sort((a,b)=>a[axis]-b[axis]||a.id-b.id);
 if(chosen.length<3)throw Error('Select at least three layers');
 const first=Math.min(...chosen.map(s=>s[axis]-extent(s))),last=Math.max(...chosen.map(s=>s[axis]+extent(s)));
 const gap=(last-first-chosen.reduce((sum,s)=>sum+2*extent(s),0))/(chosen.length-1);
 if(gap<0)throw Error('Not enough space for equal gaps');
 let cursor=first;const positions=new Map();
 for(const s of chosen){const e=extent(s);positions.set(s.id,Math.max(e,Math.min(100-e,cursor+e)));cursor+=2*e+gap;}
 return validate(shapes.map(s=>positions.has(s.id)?{...s,[axis]:positions.get(s.id)}:s));
}

// Apply one uniform transformation about the selection's enclosing center.
// Integer layer sizes are retained for compatibility with existing project files.
// Reject an invalid transform atomically instead of clamping individual layers.
export function transformSelection(shapes,ids,{scale=100,rotation=0}={}){
 const b=selectionBounds(shapes,ids);
 if(!Number.isInteger(scale)||scale<10||scale>200||!Number.isInteger(rotation)||rotation<-359||rotation>359)throw Error('Invalid selection transform');
 if(scale===100&&rotation===0)return shapes;
 const px=(b.left+b.right)/2,py=(b.top+b.bottom)/2,f=scale/100;
 const a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const next=shapes.map(layer=>{
  if(!ids.includes(layer.id))return layer;
  const x=(layer.x-px)*f,y=(layer.y-py)*f;
  return {...layer,x:round(px+x*c-y*s),y:round(py+x*s+y*c),size:Math.round(layer.size*f),angle:((layer.angle??0)+rotation+360)%360};
 });
 try{return validate(next);}catch{throw Error('Transform would exceed the artboard or supported layer size. Choose a smaller scale or move the selection.');}
}
