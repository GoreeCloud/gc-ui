import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deriveAccent, contrastRatio} from '../src/theme.js';
const tokens=JSON.parse(readFileSync(new URL('../tokens/gc.tokens.json',import.meta.url),'utf8'));
test('arbitrary sRGB samples maintain contrast on actual semantic reading surfaces',()=>{
 const seeds=new Set(['#000000','#FFFFFF','#B13571','#FFFF00','#00FF00','#00FFFF','#FF00FF']);
 // Regular 16-level RGB lattice plus edge values: representative, not exhaustive.
 for(let r=0;r<256;r+=17) for(let g=0;g<256;g+=17) for(let b=0;b<256;b+=17)
   seeds.add('#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase());
 for(const mode of ['light','dark']){
   const roles=tokens.semantic[mode];
   const surfaces=[roles.canvas,roles.surface,roles['surface-tonal']];
   for(const seed of seeds){
     const result=deriveAccent(seed,mode);
     for(const surface of surfaces) assert.ok(contrastRatio(result.brand,surface)>=4.5,seed+' '+mode+' '+surface);
     assert.ok(contrastRatio(result.brand,result.onBrand)>=4.5);
     assert.ok(contrastRatio(result.brandContainer,result.onBrandContainer)>=4.5);
     if(surfaces.every(s=>contrastRatio(seed,s)>=4.5)) assert.equal(result.brand,seed);
   }
 }
});
test('arbitrary color derivation does not require a named hue or alter input state',()=>{
 const a=deriveAccent('#b13571','light');
 const b=deriveAccent('#B13571','light');
 assert.deepEqual(a,b);
 assert.ok(Object.isFrozen(a));
 assert.equal(a.brand,'#B13571');
});

test('semantic action foreground and background update atomically',()=>{
 const css=readFileSync(new URL('../src/components.css',import.meta.url),'utf8');
 const rule=css.match(/\.gc-button \{ appearance:none;[^}]+\}/)[0];
 assert.match(rule,/transition:transform var\(--gc-motion-fast\)/);
 assert.doesNotMatch(rule,/transition:[^;]*background-color/);
});
