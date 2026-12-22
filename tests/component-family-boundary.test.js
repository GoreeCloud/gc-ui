import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("unadopted component families stay in the lab",()=>{
  const pkg=JSON.parse(read("package.json"));
  for(const name of ["adaptive-pane","attachment-selection","component-family-styles","component-families","navigation-variants"]){
    for(const ext of [".js",".d.ts",".css"])assert.ok(!existsSync(new URL("../src/"+name+ext,import.meta.url)),name+ext);
    assert.ok(!Object.keys(pkg.exports).some(k=>k.includes(name)),name);
  }
});
test("family styles use tokens, load nothing external and avoid card wrappers",()=>{
  for(const file of ["lab/component-family-styles.css","lab/navigation-variants.css"]){
    const css=read(file);
    assert.doesNotMatch(css,/@import|url\s*\(|\.gc-card\b|#[0-9a-f]{3,8}\b/i,file);
    assert.match(css,/forced-colors:active/);assert.match(css,/prefers-reduced-transparency:reduce/);
  }
});
