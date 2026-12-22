import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {checkKeyline,validateBody} from "../scripts/keyline-assets.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Keyline sprites are complete, deterministic, attributed and separately exported",()=>{
  checkKeyline();
  const registry=JSON.parse(read("assets/keyline-registry.json"));
  const pkg=JSON.parse(read("package.json"));
  for(const [variant,asset] of Object.entries(registry.assets)){
    assert.equal(pkg.exports["./keyline-"+variant],"./assets/"+asset.file);
    assert.ok(pkg.files.includes("assets/"+asset.file));
  }
  assert.ok(pkg.files.includes("assets/keyline-license.txt"));
  assert.equal(pkg.exports["./keyline-license"],"./assets/keyline-license.txt");
  assert.equal(pkg.exports["./keyline-registry"],"./assets/keyline-registry.json");
  for(const n of ["banknote","credit-card","image","video","brain","bell","search","settings","corner-sharp"])assert.ok(registry.names.includes(n),n);
});
test("SVG admission rejects active content, links, event attributes and unbalanced groups",()=>{
  for(const body of ['<script/>','<path d="M0 0" onclick="x"/>','<path d="M0 0" fill="url(x)"/>','<use href="x"/>','<g><path d="M0 0"/>','<path d="M0 0" id="x"/>'])assert.throws(()=>validateBody(body));
  validateBody('<g fill="none"><path d="M0 0L1 1" stroke="currentColor"/></g>');
});

test("Glyph Atlas distinguishes intended icon size from enlarged detail and provides small-style guidance",()=>{
 const html=read("lab/keyline.html"),js=read("lab/keyline.js"),css=read("lab/keyline.css");
 assert.match(html,/id="actual-preview"/);
 assert.match(html,/64px detail/);
 assert.match(html,/id="size-guidance"[^>]*role="status"[^>]*hidden/);
 assert.match(js,/actual-preview"\)\.append\(icon\(name,size\(\)\)\)/);
 assert.match(js,/size\(\)<=20&&\["two-tone","duotone"\]/);
 assert.match(js,/Prefer rounded stroke for functional controls/);
 assert.match(css,/\.preview-sample\+\.preview-sample/);
});
