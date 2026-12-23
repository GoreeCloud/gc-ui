import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {checkKeyline,validateBody} from "../scripts/keyline-assets.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Keyline files are complete, attributed and kept out of the main package",()=>{
  checkKeyline();
  const registry=JSON.parse(read("packages/keyline/assets/keyline-registry.json"));
  const optional=JSON.parse(read("packages/keyline/package.json"));
  const pkg=JSON.parse(read("package.json"));
  for(const [variant,asset] of Object.entries(registry.assets)){
    assert.equal(optional.exports["./"+variant],"./assets/"+asset.file);
  }
  assert.doesNotMatch(JSON.stringify([pkg.exports,pkg.files]),/keyline/);
  assert.equal(optional.version,pkg.version);
  for(const n of ["banknote","credit-card","image","video","brain","bell","search","settings","corner-sharp"])assert.ok(registry.names.includes(n),n);
});
test("SVG admission rejects active content, links, event attributes and unbalanced groups",()=>{
  for(const body of ['<script/>','<path d="M0 0" onclick="x"/>','<path d="M0 0" fill="url(x)"/>','<use href="x"/>','<g><path d="M0 0"/>','<path d="M0 0" id="x"/>'])assert.throws(()=>validateBody(body));
  validateBody('<g fill="none"><path d="M0 0L1 1" stroke="currentColor"/></g>');
});

test("Glyph Atlas distinguishes intended icon size from enlarged detail and provides small-style guidance",()=>{
 const html=read("lab/keyline.html"),js=read("lab/keyline.js"),css=read("lab/keyline.css");
 assert.match(html,/id="actual-preview"/);
 const local=[...(html+js).matchAll(/"\.\.\/([^"#?]*keyline-(?:license\.txt|registry\.json))"/g)].map(m=>m[1]);
 assert.equal(local.length,2,"license link and icon list");
 for(const path of local)assert.ok(read(path).length>0,path);
 assert.match(html,/64px detail/);
 assert.match(html,/id="size-guidance"[^>]*role="status"[^>]*hidden/);
 assert.match(js,/actual-preview"\)\.append\(icon\(name,size\(\)\)\)/);
 assert.match(js,/size\(\)<=20&&\["two-tone","duotone"\]/);
 assert.match(js,/Prefer rounded stroke for functional controls/);
 assert.match(css,/\.preview-sample\+\.preview-sample/);
});
