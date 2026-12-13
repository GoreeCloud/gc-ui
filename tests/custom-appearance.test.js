import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createStudioDraft} from "../lab/theme-studio.js";
import {createCustomAppearance,renderCustomAppearanceCss} from "../lab/custom-appearance.js";
test("qualified paired colors are isolated to owned namespace; invalid changes do not mutate",()=>{
 const attrs=new Map([["data-gc-accent","lagoon"],["data-gc-contrast","more"],["data-gc-palette","tidal"]]),vars=new Map([["--unrelated","keep"]]);
 const root={style:{setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)},setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 const c=createCustomAppearance(root),d=createStudioDraft("dune");
 assert.equal(c.apply(d,"auto"),true);assert.equal(vars.size,21);assert.equal(attrs.get("data-gc-theme"),"auto");assert.equal(attrs.has("data-gc-palette"),false);
 assert.equal(vars.get("--gc-custom-light-lens-fill"),"rgba(250,240,222,0.94)");
 const old=[...vars];d.dark.text=d.dark.canvas;assert.equal(c.apply(d,"dark"),false);assert.deepEqual([...vars],old);
 assert.equal(c.apply(createStudioDraft("tidal"),"bad"),false);assert.deepEqual([...vars],old);
 assert.equal(c.active.name,"Dune custom");c.clear();assert.deepEqual([...vars],[["--unrelated","keep"]]);assert.equal(c.active,null);
 assert.equal(attrs.get("data-gc-accent"),"lagoon");assert.equal(attrs.get("data-gc-contrast"),"more");
});
test("generated custom stylesheet keeps canonical accessibility and accent roles independent",()=>{
 const css=readFileSync(new URL("../lab/custom-appearance.css",import.meta.url),"utf8");assert.equal(css,renderCustomAppearanceCss());
 assert.match(css,/prefers-color-scheme: dark/);assert.match(css,/prefers-contrast: more/);assert.match(css,/forced-colors: active/);
 assert.doesNotMatch(css,/--gc-(brand|positive|negative|warning|wcn-)[^:]*:/);
});
