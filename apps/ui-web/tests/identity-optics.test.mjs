import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectRaster} from '../src/identity-optics.mjs';
test('empty raster does not claim contrast or a center',()=>{
 const r=inspectRaster(new Uint8ClampedArray(16),2,'#ffffff');
 assert.equal(r.coverage,0);assert.equal(r.lowContrast,null);assert.equal(r.centerOffset,null);assert.equal(r.bounds,null);
});
test('alpha weighted coverage, edge contact and contrast are measured separately',()=>{
 const pixels=new Uint8ClampedArray([0,0,0,255,255,255,255,255,0,0,0,0,0,0,0,0]);
 const r=inspectRaster(pixels,2,'#ffffff');
 assert.equal(r.coverage,50);assert.equal(r.painted,2);assert.equal(r.lowContrast,50);assert.equal(r.border,2);assert.equal(r.centerOffset,25);
 assert.deepEqual(r.bounds,{width:2,height:1});
 assert.equal(inspectRaster(pixels,2,'#000000').lowContrast,50);
 assert.throws(()=>inspectRaster(pixels,3,'#ffffff'));
});
test('partially transparent pixels contribute to coverage but not the threshold sample',()=>{
 const r=inspectRaster(new Uint8ClampedArray([0,0,0,64]),1,'#ffffff');
 assert.equal(r.painted,0);assert.equal(r.lowContrast,null);assert.equal(r.coverage,64/255*100);
});
