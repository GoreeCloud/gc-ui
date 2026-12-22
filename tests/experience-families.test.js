import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const registry=JSON.parse(read("registry/experience-families.v1.json"));
test("purpose-first registry defines distinct topologies and actions",()=>{
  assert.equal(registry.schema,"gc.experience-families.v1");
  assert.equal(registry.families.length,32);
  for(const field of ["id","primarySurface","primaryAction"]){
    assert.equal(new Set(registry.families.map(f=>f[field])).size,32,field);
  }
  for(const family of registry.families){
    assert.match(family.id,/^[a-z]+-first$/);
    assert.deepEqual(Object.keys(family),["id","purpose","primarySurface","navigation","primaryAction","signatureBehavior"]);
    assert.ok(Object.values(family).every(v=>typeof v==="string"&&v.trim().length>0));
  }
});
test("initial lab has three semantic, locally scoped prototypes",()=>{
  const html=read("lab/experiences.html"),css=read("lab/experiences.css"),js=read("lab/experiences.js");
  for(const id of ["chat","messages","photos"])assert.match(html,new RegExp('id="'+id+'"'));
  for(const label of ["prompt","message"])assert.match(html,new RegExp('for="'+label+'"'));
  assert.match(html,/<dialog[^>]*aria-labelledby="photo-name"/);
  assert.match(css,/forced-colors:active/);assert.match(css,/max-width:40rem/);
  assert.match(js,/textContent/);assert.doesNotMatch(js,/\b(fetch|localStorage|innerHTML)\b/);
  assert.match(read("docs/EXPERIENCE_ARCHITECTURE.md"),/not a live application inventory/);
});
test("experience lab bounds its panes and its browser test runs in CI",()=>{
  const css=read("lab/experiences.css");
  assert.match(css,/@media\(min-width:40\.01rem\) and \(min-height:36\.01rem\)\{\s*\.chat,\.messages\{height:calc\(100dvh/);
  assert.equal(JSON.parse(read("package.json")).scripts["browser:experience"],"node tests/browser-experience-lab.mjs");
  assert.match(read(".github/workflows/ci.yml"),/run: npm run browser:experience/);
});
