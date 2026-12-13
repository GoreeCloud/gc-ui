import {test} from 'node:test';
import assert from 'node:assert/strict';
import {INITIAL,KINDS,validate,normalize,geometry,serializeSvg,moveLayer,extent,serializeProject,parseProject,PROJECT_BYTES,placeLayer,alignLayer} from '../src/foundry-model.mjs';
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
 for(const x of [null,[],{...valid,version:3},{...valid,extra:1},{...valid,artboard:200},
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
