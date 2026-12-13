import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Identity Studio is linked, local-only and explicitly draft",()=>{
 const html=read("lab/identity-studio.html"),js=read("lab/identity-studio.js");
 assert.match(read("lab/index.html"),/identity-studio\.html/);
 assert.match(html,/default-src 'none'/);assert.match(html,/img-src 'self' blob:/);
 assert.match(js,/crypto\.subtle\.digest/);assert.match(js,/not-adequately-audited/);
 assert.doesNotMatch(js,/innerHTML|insertAdjacentHTML|localStorage|sessionStorage/);
 const registry=JSON.parse(read("registry/flat-identity-review.v1.json"));
 for(const dim of registry.dimensions)assert.ok(js.includes('"'+dim.id+'"'));
 assert.match(read("tests/browser-smoke.mjs"),/await verifyIdentityStudio/);
});
