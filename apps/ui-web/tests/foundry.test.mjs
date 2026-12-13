import {test} from 'node:test';
import assert from 'node:assert/strict';
import {INITIAL,KINDS,validate,normalize,geometry,serializeSvg,moveLayer,extent,serializeProject,parseProject,PROJECT_BYTES,placeLayer,alignLayer,subtractCircleAbove,apertureLimit,selectionBounds,translateSelection,alignSelection,distributeSelection,transformSelection} from '../src/foundry-model.mjs';
test('flat vector export deterministic, transparent, guide-free, and valid for all seven primitives',()=>{
 const shapes=KINDS.map((kind,i)=>({...INITIAL[0],id:i+1,kind,x:50,y:50}));
 const svg=serializeSvg(shapes);
 assert.equal(svg,serializeSvg(shapes));
 assert.match(svg,/viewBox="0 0 100 100"/);assert.match(svg,/fill-rule="evenodd"/);
 assert.doesNotMatch(svg,/gradient|filter|script|href|stroke|opacity|url\(/i);
 assert.equal((serializeSvg(shapes,true).match(/fill="#000000"/g)||[]).length,KINDS.length);
 assert.throws(()=>serializeSvg([]));
});
test('invalid paint, geometry, duplicate IDs and non-finite values fail closed',()=>{
 for(const patch of [{color:'url(x)'},{color:'" onclick="x'},{x:-1},{size:101},{size:NaN},{y:Infinity},{kind:'script'}])assert.throws(()=>serializeSvg([{...INITIAL[0],...patch}]));
 assert.throws(()=>validate([INITIAL[0],INITIAL[0]]));
 assert.throws(()=>validate(Array(25).fill(INITIAL[0])));
 assert.deepEqual(normalize({...INITIAL[0],size:90,x:2,y:98}),{...INITIAL[0],size:90,x:45,y:55});
});
test('layer order preserves data and respects bounds',()=>{
 const copy=moveLayer(INITIAL,1,1);
 assert.deepEqual(copy,[INITIAL[1],INITIAL[0]]);
 assert.equal(moveLayer(INITIAL,1,-1),INITIAL);
 assert.equal(moveLayer(INITIAL,99,1),INITIAL);
 assert.equal(geometry(INITIAL[1]).attrs['fill-rule'],'evenodd');
});

test('versioned editable project round trips and canonicalizes paint and angle',()=>{
 const shapes=KINDS.map((kind,i)=>({id:i+1,kind,x:50,y:50,size:48,color:'#AABBCC',angle:45}));
 const text=serializeProject(shapes), imported=parseProject(text);
 assert.equal(imported.length,KINDS.length);
 assert.deepEqual(imported,shapes.map(s=>({...s,color:'#aabbcc'})));
 assert.equal(serializeProject(imported),text);
 assert.equal(serializeSvg(imported),serializeSvg(shapes));
 assert.deepEqual(parseProject(serializeProject([])),[]);
 assert.equal(parseProject(serializeProject(INITIAL))[0].angle,0);
});
test('project import rejects malformed, unbounded and unknown content',()=>{
 const valid=JSON.parse(serializeProject(INITIAL));
 for(const x of [null,[],{...valid,version:4},{...valid,extra:1},{...valid,artboard:200},
  {...valid,layers:[{...INITIAL[0],color:'url(x)'}]},{...valid,layers:[{...INITIAL[0],extra:'x'}]},
  {...valid,layers:[{...INITIAL[0],angle:360}]},{...valid,layers:[{...INITIAL[0],id:1e9+1}]},
  {...valid,layers:[{...INITIAL[0],kind:'rect',size:80,x:50,y:50,angle:45}]}]){
  assert.throws(()=>parseProject(JSON.stringify(x)));
 }
 assert.throws(()=>parseProject('{'));
 assert.throws(()=>parseProject(' '.repeat(PROJECT_BYTES+1)));
});
test('rotation bounds constrain a layer and export matching transforms',()=>{
 const rotated=normalize({id:1,kind:'rect',x:90,y:90,size:100,color:'#3559d5',angle:405});
 assert.equal(rotated.angle,45);assert.equal(rotated.size,70);
 assert.ok(rotated.x<=100-extent(rotated)&&rotated.y<=100-extent(rotated));
 assert.match(serializeSvg([rotated]),/transform="rotate\(45 /);
 assert.equal(normalize({...rotated,angle:-45}).angle,315);
 assert.equal(geometry({id:2,kind:'hexagon',x:50,y:50,size:40,color:'#000000'}).attrs.points.split(' ').length,6);
});

test('direct placement preserves geometry, snaps and clamps without resizing',()=>{
 const s={id:1,kind:'rect',size:60,x:50,y:50,color:'#123456',angle:45};
 const moved=placeLayer(s,54,47,{snap:true});
 assert.deepEqual(moved,{...s,x:55,y:45});
 const clamped=placeLayer(s,-100,200);
 assert.equal(clamped.x,extent(s));assert.equal(clamped.y,100-extent(s));
 assert.equal(clamped.size,s.size);assert.equal(clamped.angle,s.angle);
 assert.equal(alignLayer(s,'x','start').x,extent(s));
 assert.equal(alignLayer(s,'y','end').y,100-extent(s));
 assert.throws(()=>placeLayer(s,NaN,0));assert.throws(()=>alignLayer(s,'z','start'));
});

test('parametric detail generates closed curves and controlled apertures',()=>{
 const curve={id:1,kind:'curve',x:50,y:50,size:60,color:'#123456'};
 const d0=geometry({...curve,detail:0}).attrs.d;
 const d100=geometry({...curve,detail:100}).attrs.d;
 assert.notEqual(d0,d100);
 assert.equal((d100.match(/C /g)||[]).length,4);
 assert.match(d100,/ Z$/);
 assert.equal(geometry({...curve,kind:'rect',detail:0}).attrs.rx,0);
 assert.equal(geometry({...curve,kind:'rect',detail:100}).attrs.rx,30);
 assert.notEqual(geometry({...curve,kind:'ring',detail:10}).attrs.d,geometry({...curve,kind:'ring',detail:90}).attrs.d);
 for(const shape of [{...curve,detail:101},{...curve,kind:'ring',detail:9},{...curve,kind:'circle',detail:20},{...curve,detail:0.5},{...curve,detail:null}])assert.throws(()=>validate([shape]));
 const rotated=normalize({...curve,angle:45,size:100});
 assert.equal(rotated.size,70);assert.ok(extent(rotated)<=50);
});
test('legacy project round trips; expanded shapes require version 2',()=>{
 const legacy=serializeProject(INITIAL);
 assert.equal(JSON.parse(legacy).version,1);
 assert.equal(serializeSvg(parseProject(legacy)),serializeSvg(INITIAL));
 const expanded=[{...INITIAL[0],kind:'curve',detail:80},{...INITIAL[1],detail:60}];
 const text=serializeProject(expanded);
 assert.equal(JSON.parse(text).version,2);
 assert.equal(serializeProject(parseProject(text)),text);
 assert.equal(serializeSvg(parseProject(text)),serializeSvg(expanded));
 assert.throws(()=>parseProject(JSON.stringify({...JSON.parse(text),version:1})));
});

test('contained circular subtraction preserves host and produces one compound path',()=>{
 const host={id:1,kind:'rect',x:50,y:50,size:60,color:'#123456',angle:90};
 const cutter={id:2,kind:'circle',x:56,y:50,size:16,color:'#ffffff'};
 const next=subtractCircleAbove([host,cutter],1);
 assert.equal(next.length,1);
 assert.deepEqual(next[0].cutout,{x:0,y:-.2,radius:.266667});
 assert.equal(next[0].color,host.color);
 assert.equal(geometry(next[0]).attrs['fill-rule'],'evenodd');
 assert.match(serializeSvg(next),/transform="rotate\(90 50 50\)"/);
 assert.equal(JSON.parse(serializeProject(next)).version,3);
 assert.deepEqual(parseProject(serializeProject(next)),next);
 assert.throws(()=>parseProject(JSON.stringify({...JSON.parse(serializeProject(next)),version:2})));
 assert.equal(subtractCircleAbove([host,cutter],1)[0].size,60);
 assert.equal(geometry({...next[0],x:45,y:45,size:50}).tag,'path');
});
test('opening validation is conservative across supported contours',()=>{
 const host={id:1,kind:'rect',x:50,y:50,size:60,color:'#123456'};
 for(const kind of KINDS.filter(k=>k!=='ring')){
  const s={...host,kind,cutout:{x:0,y:0,radius:.25}};
  assert.ok(apertureLimit(s)>.25);
  assert.equal(geometry(s).attrs['fill-rule'],'evenodd');
  assert.throws(()=>validate([{...s,cutout:{x:.9,y:0,radius:.25}}]));
 }
 const cutter={id:2,kind:'circle',x:76,y:50,size:16,color:'#ffffff'};
 assert.throws(()=>subtractCircleAbove([host,cutter],1));
 assert.throws(()=>subtractCircleAbove([{...host,kind:'ring'}, {...cutter,x:50}],1));
 assert.throws(()=>subtractCircleAbove([host,{...cutter,kind:'rect'}],1));
 for(const cutout of [null,{x:0,y:0,radius:.001},{x:0,y:0,radius:NaN},{x:0,y:0,radius:.25,extra:1}])assert.throws(()=>validate([{...host,cutout}]));
});

test('group translation keeps relative geometry and clamps the entire selection',()=>{
 const shapes=[{...INITIAL[0],x:25,y:30,size:20},{...INITIAL[1],x:70,y:60,size:20},{id:3,kind:'circle',x:80,y:80,size:12,color:'#123456'}];
 const ids=[1,2],moved=translateSelection(shapes,ids,12,7,{snap:true,anchorId:1});
 assert.equal(moved[0].x,35);assert.equal(moved[1].x,80);assert.equal(moved[0].y,35);assert.equal(moved[1].y,65);
 assert.equal(moved[2],shapes[2]);assert.equal(moved[0].size,shapes[0].size);
 const clamped=translateSelection(shapes,ids,90,90);
 assert.equal(selectionBounds(clamped,ids).right,100);assert.equal(selectionBounds(clamped,ids).bottom,100);
 assert.equal(clamped[1].x-clamped[0].x,45);
 assert.equal(selectionBounds(alignSelection(shapes,ids,'x','start'),ids).left,0);
 assert.equal(selectionBounds(alignSelection(shapes,ids,'y','end'),ids).bottom,100);
 assert.throws(()=>translateSelection(shapes,[],1,2));assert.throws(()=>translateSelection(shapes,ids,NaN,2));
});
test('distribution uses equal edge gaps with unequal geometry and retains layer order',()=>{
 const shapes=[{id:1,kind:'circle',x:80,y:50,size:20,color:'#123456'},{id:2,kind:'circle',x:15,y:50,size:10,color:'#123456'},{id:3,kind:'circle',x:35,y:50,size:30,color:'#123456'}];
 const ids=[1,2,3],next=distributeSelection(shapes,ids,'x');
 assert.deepEqual(next.map(s=>s.id),[1,2,3]);
 assert.equal(next[1].x,15);assert.equal(next[2].x,45);assert.equal(next[0].x,80);
 assert.equal(next[2].x-extent(next[2])-next[1].x-extent(next[1]),next[0].x-extent(next[0])-next[2].x-extent(next[2]));
 assert.throws(()=>distributeSelection(shapes,[1,2],'x'));
 assert.throws(()=>distributeSelection(shapes.map(s=>({...s,x:50})),ids,'x'));
});

test('group nudge preserves fractional positions on the unmoved axis',()=>{
 const shapes=[{...INITIAL[0],x:25.25,y:30.125,size:20},{...INITIAL[1],x:70.25,y:60.125,size:20}];
 const next=translateSelection(shapes,[1,2],1,0);
 assert.deepEqual(next.map(s=>[s.x,s.y]),[[26.25,30.125],[71.25,60.125]]);
});

test('group scale and rotation share a pivot and preserve unselected layers',()=>{
 const shapes=[{id:1,kind:'circle',x:30,y:50,size:20,color:'#123456'},{id:2,kind:'rect',x:70,y:50,size:20,color:'#abcdef',angle:0},{id:3,kind:'ring',x:80,y:80,size:12,color:'#123456'}];
 const next=transformSelection(shapes,[1,2],{scale:50,rotation:90});
 assert.deepEqual(next.slice(0,2).map(s=>[s.x,s.y,s.size,s.angle]),[[50,40,10,90],[50,60,10,90]]);
 assert.equal(next[2],shapes[2]);
 assert.equal(serializeSvg(parseProject(serializeProject(next))),serializeSvg(next));
 assert.equal(transformSelection(shapes,[1,2]),shapes);
});
test('invalid collective transforms fail atomically without resizing individual layers',()=>{
 const shapes=[{...INITIAL[0],x:20,y:50,size:20},{...INITIAL[1],x:80,y:50,size:20}];
 assert.throws(()=>transformSelection(shapes,[1,2],{scale:200}),/exceed/);
 assert.throws(()=>transformSelection(shapes,[1,2],{scale:10}),/exceed/);
 assert.throws(()=>transformSelection(shapes,[1,2],{rotation:360}),/Invalid/);
 assert.deepEqual(shapes.map(s=>[s.x,s.size]),[[20,20],[80,20]]);
});
