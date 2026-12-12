import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ATLAS,ATLAS_FAMILIES,applyAtlasTheme,renderAtlasCss} from "../lab/theme-atlas.js";
import {contrastRatio} from "../src/theme.js";
const tokens=JSON.parse(readFileSync(new URL("../tokens/gc.tokens.json",import.meta.url)));
test("eighteen original palettes preserve readable text, accents and functional color contrast",()=>{
 assert.equal(Object.keys(ATLAS).length,9);
 for(const [family,p] of Object.entries(ATLAS))for(const mode of ["light","dark"]){
  const t=p[mode], backgrounds=[t.canvas,t.surface,t["surface-tonal"],t["lens-solid"]];
  assert.equal(new Set(backgrounds).size,4);
  for(const bg of backgrounds){
   for(const role of ["text","text-soft"])assert.ok(contrastRatio(t[role],bg)>=4.5,family+" "+mode+" "+role+" "+bg);
   for(const role of ["outline","focus-ring"])assert.ok(contrastRatio(t[role],bg)>=3,family+" "+mode+" "+role+" "+bg);
   for(const role of ["positive","warning","negative"])assert.ok(contrastRatio(tokens.semantic[mode][role],bg)>=4.5,family+" "+mode+" "+role+" "+bg);
   for(const accent of Object.values(tokens.accents))assert.ok(contrastRatio(accent[mode].brand,bg)>=4.5,family+" "+mode+" "+accent[mode].brand+" "+bg);
  }
  assert.ok(Object.isFrozen(t));assert.ok(Object.isFrozen(p));
 }
});
test("invalid choices fail before mutation; reset preserves independent preferences",()=>{
 const attrs=new Map([["data-gc-accent","ember"],["data-gc-contrast","more"]]);
 const root={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 for(const family of ATLAS_FAMILIES)assert.equal(applyAtlasTheme(root,{family,mode:"dark"}).family,family);
 const before=[...attrs];for(const family of ["__proto__","constructor","unknown"])assert.throws(()=>applyAtlasTheme(root,{family}),RangeError);
 assert.throws(()=>applyAtlasTheme(root,{mode:"invalid"}),RangeError);assert.deepEqual([...attrs],before);
 applyAtlasTheme(root);assert.equal(attrs.has("data-gc-palette"),false);assert.equal(attrs.get("data-gc-theme"),"auto");
 assert.equal(attrs.get("data-gc-accent"),"ember");assert.equal(attrs.get("data-gc-contrast"),"more");
});
test("generated scoped CSS matches source, includes system modes and accessibility fallbacks",()=>{
 const css=readFileSync(new URL("../lab/theme-atlas.css",import.meta.url),"utf8");
 assert.equal(css,renderAtlasCss());
 assert.match(css,/prefers-color-scheme: dark/);assert.match(css,/prefers-reduced-transparency: reduce/);
 assert.match(css,/data-gc-contrast="more"/);assert.doesNotMatch(css,/--gc-(brand|positive|negative|warning|wcn-)/);
});
